import * as THREE from 'three';
import { getModelLibrary } from './AnimalModels.js';
import { roomFaces } from './DungeonKit.js';
import { CELL, WALL_H, TILE } from '../../shared/map/GameMap.js';

// 건축 모듈(기둥·벽 몰딩 패널·벽-천장 아치 리브·천장 서까래)을 씬에 깐다.
// Tripo GLB 를 같은 모양으로 여러 개 놓으므로 InstancedMesh 로 그린다:
//   모델 하나 = 지오메트리 1 + 재질(텍스처) 1 → 종류별 드로우콜 1회, 텍스처도 한 번만 GPU 에 올라간다.
// 천장에 다는 것(서까래·리브)은 ceilingLayer 에 둔다 → 술래 탑뷰(레이어 0)에서는 보이지 않아
// 위에서 내려다보는 시야를 가리지 않는다.
// 모델이 아직 안 왔거나 못 받으면 아무것도 그리지 않는다 (장식이라 없어도 게임은 그대로).

const Y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

// 모델 이름 + 자리 목록 → InstancedMesh (모델이 도착한 뒤에 만든다)
//   fit: {x,y,z} 목표 크기(m). 안 준 축은 준 축 배율을 따라 모양이 유지된다.
//   layer: 0 = 플레이어·술래 모두, 그 외 = 그 레이어 카메라만 (천장 레이어)
//   glow: 0보다 크면 재질을 복제해 텍스처를 스스로 살짝 밝힌다 (천장 부품처럼 빛이 안 닿는 곳)
export function instancedModel(name, places, { fit = {}, layer = 0, cast = false, glow = 0, onReady = null } = {}) {
  const group = new THREE.Group();
  group.name = 'inst:' + name;
  const lib = getModelLibrary();
  if (!lib?.defs?.[name] || !places.length) return group;
  const build = () => {
    // 정규화된 모델(크기·중심·바닥 맞춤이 끝난 상태)에서 지오메트리·재질을 꺼내 공유한다
    const proto = lib.get(name);
    if (!proto) return;
    proto.updateMatrixWorld(true);
    let geo = null, mat = null;
    proto.traverse((o) => {
      if (geo || !o.isMesh) return;
      geo = o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld); // 정규화 변환까지 지오메트리에 굽는다
      mat = o.material;
    });
    if (!geo || !mat) return;
    if (glow > 0) {
      mat = mat.clone();
      mat.emissive = new THREE.Color(0xffffff);
      mat.emissiveMap = mat.map || null;
      mat.emissiveIntensity = glow;
      mat.needsUpdate = true;
    }
    geo.computeBoundingBox();
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    const sx = fit.x ? fit.x / Math.max(size.x, 1e-6) : null;
    const sy = fit.y ? fit.y / Math.max(size.y, 1e-6) : null;
    const sz = fit.z ? fit.z / Math.max(size.z, 1e-6) : null;
    const h = sy ?? sx ?? sz ?? 1; // 안 준 축은 준 축의 배율을 따른다 (모양 유지)
    _s.set(sx ?? h, sy ?? h, sz ?? h);
    const im = new THREE.InstancedMesh(geo, mat, places.length);
    for (let i = 0; i < places.length; i++) {
      const p = places[i];
      _q.setFromAxisAngle(Y, p.ry || 0);
      _p.set(p.x, p.y || 0, p.z);
      im.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    im.userData.noCast = !cast;
    if (layer) im.layers.set(layer);
    im.computeBoundingSphere();
    group.add(im);
    onReady?.();
  };
  if (lib.has(name)) build();
  else {
    lib.onReady(name, build);
    lib.load(name);
  }
  return group;
}

// ── 자리 목록 만들기 ──────────────────────────────────────────────

const DOOR_CLEAR = 3.5; // 탈출문 중심에서 이만큼 안에는 벽 장식을 두지 않는다 (m)

// (x,z) 에서 방향 (dx,dz) 로 ±half 만큼 뻗은 선분이 전부 바닥(벽·소품 밖) 위에 있는가 — 들보·아치가 벽을 관통하지 않게
function spanClear(map, x, z, dx, dz, half) {
  for (let u = -half; u <= half + 1e-6; u += 0.4) {
    const px = x + dx * u, pz = z + dz * u;
    if (map.tile(Math.floor(px / CELL), Math.floor(pz / CELL)) !== TILE.FLOOR) return false; // 벽·기둥·문
    if (map.bounds && Math.hypot(px - map.bounds.x, pz - map.bounds.z) > map.bounds.r - 0.3) return false;
  }
  return true;
}

// 둥근 벽(궁전): 원 둘레에 count 개, 벽면에서 inset 만큼 안쪽. 앞면(+Z)이 홀 안쪽을 본다.
export function ringPlaces(map, count, inset = 0.1, phase = 0) {
  const b = map.bounds;
  const out = [];
  for (let i = 0; i < count; i++) {
    const th = phase + (i / count) * Math.PI * 2;
    out.push({
      x: b.x + Math.sin(th) * (b.r - inset),
      z: b.z - Math.cos(th) * (b.r - inset),
      ry: -th,
    });
  }
  return out;
}

// 격자 벽면(미로): 방의 네 벽면을 따라 spacing 간격으로. 뒤가 진짜 벽인 곳만.
export function roomWallPlaces(map, { max = 24, spacing = 4.4, skipDoor = 6, skipTorch = 2.6 } = {}) {
  const out = [];
  const nearDoor = (x, z) => map.doors.some((d) => Math.hypot(x - d.center.x, z - d.center.z) < skipDoor);
  const nearTorch = (x, z) => map.torches.some((t) => Math.hypot(x - t.x, z - t.z) < skipTorch);
  for (const room of map.rooms || []) {
    for (const f of roomFaces(room)) {
      const len = f.to - f.from;
      if (len < 3) continue;
      const n = Math.max(1, Math.round(len / spacing));
      for (let i = 0; i < n && out.length < max; i++) {
        const t = f.from + ((i + 0.5) * len) / n;
        // 패널 뒤가 벽인지 (통로 구멍·모서리 밖은 제외) — 가운데 + 양 끝
        let ok = true;
        for (const d of [-1, 0, 1]) {
          const u = t + d * Math.min(1.1, len / 2 - 0.2);
          const wx = f.axis === 'z' ? u : f.at + f.out * 0.5;
          const wz = f.axis === 'z' ? f.at + f.out * 0.5 : u;
          if (map.tile(Math.floor(wx / CELL), Math.floor(wz / CELL)) !== TILE.WALL) { ok = false; break; }
        }
        if (!ok) continue;
        const x = f.axis === 'z' ? t : f.at - f.out * 0.06;
        const z = f.axis === 'z' ? f.at - f.out * 0.06 : t;
        if (nearDoor(x, z) || nearTorch(x, z)) continue;
        out.push({ x, z, ry: f.ry });
      }
    }
  }
  return out;
}

// 천장 서까래(아치 들보): 방을 가로질러 span 폭으로. 폭이 다른 방은 폭별로 묶는다.
// 아치 꼭대기가 천장(WALL_H)에 닿도록 y 를 잡는다 (모델 높이 = 0.417 × 폭).
export function rafterGroups(map, { gap = 12, max = 30 } = {}) {
  const groups = new Map(); // span(0.5 단위) → 자리 목록
  let total = 0;
  for (const room of map.rooms || []) {
    const w = room.x1 - room.x0, d = room.z1 - room.z0;
    if (Math.min(w, d) < 4.5) continue;
    const acrossX = d <= w; // 좁은 쪽을 가로지른다
    const span = Math.min((acrossX ? d : w) - 0.4, 12);
    const along = acrossX ? w : d;
    const n = Math.max(1, Math.min(3, Math.round(along / gap)));
    const key = Math.round(span * 2) / 2;
    const list = groups.get(key) || [];
    for (let i = 0; i < n && total < max; i++, total++) {
      const t = (acrossX ? room.x0 : room.z0) + ((i + 0.5) * along) / n;
      const y = WALL_H - 0.417 * key + 0.05;
      // 들보 폭 전체가 바닥 위인 자리만 (방 안 기둥·벽을 관통하지 않게)
      if (acrossX) {
        const cz = room.z0 + d / 2;
        if (spanClear(map, t, cz, 0, 1, span / 2 - 0.3)) list.push({ x: t, z: cz, y, ry: Math.PI / 2 });
      } else {
        const cx = room.x0 + w / 2;
        if (spanClear(map, cx, t, 1, 0, span / 2 - 0.3)) list.push({ x: cx, z: t, y, ry: 0 });
      }
    }
    groups.set(key, list);
  }
  return groups;
}

// ── 테마별 실제 배치 ────────────────────────────────────────────

// 궁전(둥근 홀): 벽 몰딩 패널 24 + 벽-천장 리브 12 + 천장 서까래 고리 12
export function buildRoundArch(scene, map, theme, ceilingLayer) {
  const arch = theme.arch;
  if (!arch) return;
  const b = map.bounds;
  if (arch.panel) {
    // 탈출문 자리는 비운다 (2026-11-29: 문틀과 몰딩 패널이 겹쳐 있었다)
    // 네모 방 통로 자리도 비우고(2026-12-02), 네모 방 벽에도 같은 몰딩 패널 (방 벽면을 따라 — roomWallPlaces 를 방 상자만으로)
    const passOpen = (p) => (map.annexes || []).some(({ passage: q }) => Math.hypot(p.x - (q.x0 + q.x1) / 2, p.z - (q.z0 + q.z1) / 2) < DOOR_CLEAR + 1.5);
    const panels = ringPlaces(map, 24, 0.16).filter((p) => !passOpen(p) && !map.doors.some((d) => Math.hypot(p.x - d.center.x, p.z - d.center.z) < DOOR_CLEAR));
    if (map.annexes?.length) panels.push(...roomWallPlaces(Object.assign(Object.create(map), { rooms: map.annexes.map((a) => a.room) }), { spacing: 4.6, skipDoor: 4.2 }));
    scene.add(instancedModel(arch.panel, panels, { fit: { x: 2.5, y: 2.3 } }));
  }
  if (arch.rib) {
    // 벽 위쪽에서 안쪽 천장으로 휘는 리브: 밑동이 벽(바깥), 끝이 천장(안쪽)
    const ribs = [];
    const n = 12;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const at = { x: b.x + Math.sin(th) * b.r, z: b.z - Math.cos(th) * b.r };
      if ((map.annexes || []).some(({ passage: q }) => Math.hypot(at.x - (q.x0 + q.x1) / 2, at.z - (q.z0 + q.z1) / 2) < 6)) continue; // 통로 위는 비움
      ribs.push({
        x: b.x + Math.sin(th) * (b.r - 0.4),
        z: b.z - Math.cos(th) * (b.r - 0.4),
        y: 8.6,
        ry: Math.PI / 2 - th,
      });
    }
    scene.add(instancedModel(arch.rib, ribs, { fit: { y: 5.4 }, layer: ceilingLayer, glow: 0.16 }));
  }
  if (arch.rafter) {
    // 천장 서까래 고리: 반지름 17m 원 위에 최대 12개. 2026-11-29: 안쪽 벽 덩어리(천장까지 닿음)를 관통하던 것(12개 중 8개) →
    // 각도를 잘게 훑어, 들보 전체 폭이 벽에 안 닿는 자리만 고르고 서로 너무 붙지 않게 놓는다.
    const ring = [];
    const span = 8.6;
    const R = 17;
    const minGap = (Math.PI * 2) / 14;
    const steps = 144;
    const taken = [];
    for (let i = 0; i < steps && ring.length < 12; i++) {
      const th = (i / steps) * Math.PI * 2;
      if (taken.some((t) => Math.abs(Math.atan2(Math.sin(th - t), Math.cos(th - t))) < minGap)) continue;
      const x = b.x + Math.sin(th) * R, z = b.z - Math.cos(th) * R;
      if (!spanClear(map, x, z, Math.cos(th), Math.sin(th), span / 2 + 0.5)) continue;
      taken.push(th);
      ring.push({ x, z, y: WALL_H - 0.417 * span + 0.05, ry: -th });
    }
    scene.add(instancedModel(arch.rafter, ring, { fit: { x: span }, layer: ceilingLayer, glow: 0.16 }));
  }
}

// 격자 맵(미로): 방벽 몰딩 패널 + 천장 서까래
export function buildGridArch(scene, map, theme, ceilingLayer) {
  const arch = theme.arch;
  if (!arch) return;
  if (arch.panel) {
    // 미로: 네모 장식은 바닥이 아니라 벽 위쪽(창문처럼 눈높이 위 y 2.7~4.2m)에 건다 (2026-11-29 사용자 지시)
    const panels = roomWallPlaces(map, { max: 20, spacing: 4.6 }).map((p) => ({ ...p, y: 2.7 }));
    scene.add(instancedModel(arch.panel, panels, { fit: { x: 2.4, y: 1.5 } }));
  }
  if (arch.rafter) {
    for (const [span, places] of rafterGroups(map, { max: 18 })) {
      scene.add(instancedModel(arch.rafter, places, { fit: { x: span }, layer: ceilingLayer, glow: 0.16 }));
    }
  }
}
