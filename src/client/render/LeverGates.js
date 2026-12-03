import * as THREE from 'three';
import { WALL_H } from '../../shared/map/GameMap.js';
import { placeModel } from './MapModels.js';

// 레버 문 그리기 (2026-12-03 사용자, 미로). 판정·상태는 맵(map.closedGates — GameSession 이 스냅샷으로 맞춤), 여기는 모양·움직임만.
//  · 문틀 위 벽(lintel): 문 줄 위 openH ~ 천장. 벽 재질(world UV)이라 옆벽과 벽돌이 이어진다
//  · 문판: 닫히면 쿵 내려오고(closeSec), 열리면 천천히 올라가 위 벽 속에 숨는다(openSec, 아래 peek 만 보임)
//  · 레버: 문 양쪽 옆벽에 받침 + 손잡이 (열림 = 위로, 닫힘 = 아래로)
//  모델(themes.js maze.leverGate.models)이 있으면 그것, 없으면 코드 도형.

export function buildLeverGates(scene, map, cfg, wallMat) {
  if (!cfg || !map.gates?.length) return null;
  const mats = {
    wood: new THREE.MeshStandardMaterial({ color: cfg.colors.wood, roughness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({ color: cfg.colors.iron, roughness: 0.55, metalness: 0.6 }),
    knob: new THREE.MeshStandardMaterial({ color: cfg.colors.knob, roughness: 0.5 }),
  };
  const items = map.gates.map((g) => buildOne(scene, g, cfg, mats, wallMat));
  return {
    update(dt) {
      items.forEach((it, i) => it.step(map.closedGates.has(i), dt));
    },
  };
}

// 모델(늦게 받아져도 그때 바뀜 — placeModel) 또는 코드 도형. 모델은 폭·높이 안에 들어가게 같은 비율로 줄이고 가운데 아래 = 원점
//  afterFit(m): 맞춘 뒤 한 번 더 손볼 것 (손잡이 회전축 옮기기 등)
function modelOr(name, size, fallback, { rotY = 0, onModel = null, afterFit = null } = {}) {
  return placeModel(name, {
    fallback: fallback(),
    decorate: (m) => {
      m.rotation.y = rotY;
      onModel?.();
      const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.scale.multiplyScalar(Math.min(size.x / (s.x || 1), size.y / (s.y || 1)));
      const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3());
      m.position.sub(new THREE.Vector3(c.x, b2.min.y, c.z));
      afterFit?.(m);
    },
  });
}

// 모델 m 의 아래쪽 low(0~1) 높이 안에 든 꼭짓점들의 상자. 손잡이 경첩 블록 찾기용.
//  decorate 는 holder 에 붙이기 전에 불리므로(MapModels.placeModel) m 의 월드 행렬 = holder 안 좌표
function lowBox(m, low) {
  m.updateWorldMatrix(false, true);
  const all = new THREE.Box3().setFromObject(m);
  const cut = all.min.y + (all.max.y - all.min.y) * low;
  const box = new THREE.Box3(), v = new THREE.Vector3();
  m.traverse((o) => {
    const pos = o.isMesh && o.geometry.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y <= cut) box.expandByPoint(v);
    }
  });
  return box;
}

function buildOne(scene, g, cfg, mats, wallMat) {
  const ry = g.along === 'x' ? 0 : Math.PI / 2; // 문판 앞면 = 통로 방향
  const root = new THREE.Group();
  root.position.set(g.center.x, 0, g.center.z);
  root.rotation.y = ry;
  scene.add(root);

  // 문 위 벽: 칸마다 상자 (벽 재질의 world UV 가 칸 단위라 같이 맞음)
  const top = WALL_H - cfg.openH, cell = g.span / g.cells.length;
  const lintelGeo = new THREE.BoxGeometry(cell, top, cell);
  g.cells.forEach((_, k) => {
    const b = new THREE.Mesh(lintelGeo, wallMat);
    b.position.set(-g.span / 2 + cell * (k + 0.5), cfg.openH + top / 2, 0);
    b.castShadow = b.receiveShadow = true;
    root.add(b);
  });

  // 문판
  const slab = modelOr(cfg.models.slab, { x: g.span, y: cfg.openH }, () => codeSlab(g.span, cfg, mats));
  root.add(slab);
  const lift = cfg.openH - cfg.peek;

  // 레버들 (월드 좌표, 벽 법선 쪽을 봄)
  const levers = g.levers.map((l) => {
    const grp = new THREE.Group();
    grp.position.set(l.x, cfg.lever.y, l.z);
    grp.rotation.y = Math.atan2(l.nx, l.nz); // 앞(+z) = 벽 바깥(통로 쪽)
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, cfg.lever.out);
    // 받침 모델이면 손잡이 경첩을 받침 앞면 가운데에 (2026-12-03 사용자 "손잡이가 너무 떨어져 있음")
    const onBase = (m) => (pivot.position.z = new THREE.Box3().setFromObject(m).max.z + cfg.lever.hubOut);
    const base = modelOr(cfg.models.base, { x: cfg.lever.base, y: cfg.lever.base }, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.22), mats.iron);
      m.position.set(0, 0.4, 0.11);
      const o = new THREE.Group();
      o.add(m);
      return o;
    }, { afterFit: onBase });
    base.position.y = -cfg.lever.base / 2;
    // 손잡이 모델은 막대가 −X 로 기울어 있음 → Y 로 90° 돌려 벽 밖(+z)으로 기울게. 모델이면 열림 0, 닫힘 π − 2×기울기
    const handle = modelOr(cfg.models.handle, { x: cfg.lever.len, y: cfg.lever.len }, () => {
      const o = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, cfg.lever.len, 8), mats.iron);
      bar.position.y = cfg.lever.len / 2;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.knob);
      knob.position.y = cfg.lever.len;
      o.add(bar, knob);
      return o;
    }, {
      rotY: Math.PI / 2,
      onModel: () => (pivot.userData.model = true),
      // 회전축 = 경첩 블록 가운데 (예전엔 모델 바닥 가운데라 닫힐 때 손잡이가 벽에서 멀리 휙 나갔다)
      afterFit: (m) => m.position.sub(lowBox(m, cfg.lever.hubLow).getCenter(new THREE.Vector3())),
    });
    pivot.add(handle);
    grp.add(base, pivot);
    scene.add(grp);
    return pivot;
  });

  let c = 0; // 0 열림 … 1 닫힘
  return {
    step(closed, dt) {
      const target = closed ? 1 : 0;
      if (c !== target) c = closed ? Math.min(1, c + dt / cfg.closeSec) : Math.max(0, c - dt / cfg.openSec);
      const e = closed ? c * c : 1 - (1 - c) * (1 - c); // 닫힘 = 떨어지듯 빨라짐, 열림 = 처음에 빨리 끌어올림
      slab.position.y = (1 - e) * lift;
      for (const p of levers) {
        const [a, b] = p.userData.model ? [0, Math.PI - 2 * cfg.lever.modelLean] : [cfg.lever.angle, Math.PI - cfg.lever.angle];
        p.rotation.x = THREE.MathUtils.lerp(a, b, c);
      } // 열림 = 손잡이 위로, 닫힘 = 아래로 (둘 다 벽에서 angle 만큼 기울어 나옴)
    },
  };
}

// 모델이 없을 때: 나무 판자 + 쇠 띠 3줄 + 아래 쇠 가시
function codeSlab(span, cfg, mats) {
  const o = new THREE.Group();
  const h = cfg.openH, t = cfg.slabT;
  const wood = new THREE.Mesh(new THREE.BoxGeometry(span, h, t), mats.wood);
  wood.position.y = h / 2;
  o.add(wood);
  for (const y of [0.18, 0.5, 0.82]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(span + 0.04, 0.32, t + 0.08), mats.iron);
    band.position.y = h * y;
    o.add(band);
  }
  const spikes = Math.round(span / 0.9);
  const cone = new THREE.ConeGeometry(0.12, 0.45, 6);
  for (let k = 0; k < spikes; k++) {
    const s = new THREE.Mesh(cone, mats.iron);
    s.rotation.x = Math.PI;
    s.position.set(-span / 2 + (span / spikes) * (k + 0.5), -0.2, 0);
    o.add(s);
  }
  o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return o;
}
