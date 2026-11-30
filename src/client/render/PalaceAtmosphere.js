import * as THREE from 'three';
import { VIEW_H } from '../../shared/map/GameMap.js';
import { glowTexture } from './DungeonKit.js';
import { quad, geometry, rgbOf, buildWindowLight } from './WindowLight.js';

// 마왕 궁전의 공기·빛 (2026-11-28, docs/art_direction_dark_palace.md 1단계)
// 진짜 조명은 2개(반구광·키) + 림 하나뿐 — 여기서는 **가짜 빛**만 만든다:
//   · 횃불·샹들리에·문·창 아래 바닥의 따뜻한 빛 웅덩이 (가산 합성 원형 판)
//   · 창에서 바닥으로 비스듬히 내리꽂히는 스테인드글라스 빛줄기
//   · 바닥 가까이 떠도는 붉은 안개
//   · 공중에 떠다니는 붉은 불티 (Points)
// 판은 전부 한 덩어리(정점 색)로 합쳐 그리기 횟수를 3번만 늘린다.

const EMBERS = 120;
const HALL_TOP = VIEW_H + 1;

export function buildPalaceAtmosphere(scene, map, theme) {
  const L = theme.light || {};
  const warm = rgbOf(L.pool ?? 0xff8a3c);
  const deep = rgbOf(L.poolDeep ?? 0xd8304a);
  const haze = rgbOf(L.haze ?? 0x8a1030);
  const group = new THREE.Group();
  group.userData.noInk = true;
  scene.add(group);

  // ── 1) 빛 웅덩이 (바닥·벽) ─────────────────────────────────
  const P = { pos: [], uv: [], col: [], idx: [], n: 0 };
  const floorPool = (x, z, r, col, a, y = 0.025) => quad(P, x, y, z, r, 0, 0, 0, 0, r, [...col, a]);
  const wallPool = (x, y, z, nx, nz, w, h, col, a) => {
    // 벽에 붙은 세로 판: 가로 = 벽을 따라가는 방향, 세로 = 위
    const tx = nz, tz = -nx;
    quad(P, x + nx * 0.05, y, z + nz * 0.05, tx * w, 0, tz * w, 0, h, 0, [...col, a]);
  };

  // 벽 횃불이 없으면(torches:false) 그 빛 웅덩이도 없다 — 있으면 광원 없는 빛이 바닥에 뜬다
  if (theme.torches !== false) {
    for (const t of map.torches) {
      const nx = t.nx || 0, nz = t.nz || 1;
      floorPool(t.x + nx * 1.7, t.z + nz * 1.7, 3.6, warm, 0.42);
      wallPool(t.x, 2.9, t.z, nx, nz, 1.7, 1.9, warm, 0.3);
    }
  }
  for (const p of map.props) {
    if (p.kind === 'chandelier') floorPool(p.x, p.z, 5.2, warm, 0.26); // 은은하게 (2026-11-29)
    // 창 아래 바닥 빛은 2) 빛줄기 쪽에서 창 모양(창살 무늬)으로 그린다
  }
  for (const d of map.doors) {
    // 문 앞 바닥: 진홍 빛이 새어 나온다
    const nx = -d.dir.x, nz = -d.dir.z;
    floorPool(d.center.x + nx * 2.4, d.center.z + nz * 2.4, 3.2, deep, 0.3);
    wallPool(d.center.x, 2.2, d.center.z, nx, nz, 2.6, 2.2, deep, 0.16);
  }
  // 왕좌 앞 따뜻한 웅덩이 (왕좌 소품 자리)
  for (const p of map.props) if (p.kind === 'throne') floorPool(p.x, p.z - 3.4, 4.2, warm, 0.2);
  // 바닥 가까이 붉은 안개 (높이를 달리한 큰 판 3장 — 가산이라 겹치면 더 밝다)
  const b = map.bounds;
  if (b) {
    for (const [y, r, a] of [[0.14, b.r * 1.05, 0.022], [0.5, b.r * 0.95, 0.018], [0.9, b.r * 0.8, 0.014]]) {
      floorPool(b.x, b.z, r, haze, a, y);
    }
  }


  // ── 2) 스테인드글라스 빛줄기 (창 → 바닥) — render/WindowLight.js (2026-11-30 미술실 햇살 창과 같이 쓰려고 빼냄)
  // 창 유리 (PalaceBuilder: 창 5.2m, 위끝 VIEW_H 7.5). 빛이 1m 내려올 때 0.85m 방 안쪽으로.
  const windowLight = buildWindowLight(group, map, { kinds: ['window'], win: { yB: 2.7, yT: 7.0, hw: 1.05 }, color: L.shaft ?? 0xb060ff });

  // 빛 웅덩이는 창 빛(위 루프)까지 다 모은 뒤 한 번에 만든다
  const pools = new THREE.Mesh(
    geometry(P, true),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)'),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  pools.renderOrder = 2;
  pools.userData.noInk = true;
  group.add(pools);


  // ── 3) 떠다니는 불티 ──────────────────────────────────────────
  const er = b ? b.r - 3 : 12;
  const ex = b ? b.x : 0, ez = b ? b.z : 0;
  const base = new Float32Array(EMBERS * 3);
  const seed = new Float32Array(EMBERS * 3);
  const pos = new Float32Array(EMBERS * 3);
  const ecol = new Float32Array(EMBERS * 3);
  const emberCol = rgbOf(L.ember ?? 0xff7a36);
  for (let i = 0; i < EMBERS; i++) {
    const ang = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random()) * er;
    base[i * 3] = ex + Math.cos(ang) * rad;
    base[i * 3 + 1] = Math.random() * HALL_TOP;
    base[i * 3 + 2] = ez + Math.sin(ang) * rad;
    seed[i * 3] = 0.25 + Math.random() * 0.6; // 위로 뜨는 속도
    seed[i * 3 + 1] = Math.random() * Math.PI * 2; // 흔들림 위상
    seed[i * 3 + 2] = 0.4 + Math.random() * 0.9; // 밝기
    const k = seed[i * 3 + 2];
    ecol[i * 3] = emberCol[0] * k;
    ecol[i * 3 + 1] = emberCol[1] * k;
    ecol[i * 3 + 2] = emberCol[2] * k;
    pos.set([base[i * 3], base[i * 3 + 1], base[i * 3 + 2]], i * 3);
  }
  const egeo = new THREE.BufferGeometry();
  egeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  egeo.setAttribute('color', new THREE.BufferAttribute(ecol, 3));
  const dots = new THREE.Points(
    egeo,
    new THREE.PointsMaterial({
      size: 0.075,
      map: glowTexture('rgba(255,255,255,1)', 'rgba(255,235,210,0.8)', 'rgba(255,170,90,0)'),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    }),
  );
  dots.userData.noInk = true;
  dots.renderOrder = 4;
  group.add(dots);

  let last = -1;
  return {
    update(time) {
      // 불티: 위로 천천히 떠오르며 좌우로 흔들린다 (꼭대기에서 다시 바닥으로)
      if (last < 0 || time - last > 0.016) {
        last = time;
        const arr = egeo.getAttribute('position').array;
        for (let i = 0; i < EMBERS; i++) {
          const j = i * 3;
          const y = (base[j + 1] + time * seed[j]) % HALL_TOP;
          arr[j] = base[j] + Math.sin(time * 0.55 + seed[j + 1] + y * 0.2) * 0.5;
          arr[j + 1] = y;
          arr[j + 2] = base[j + 2] + Math.cos(time * 0.43 + seed[j + 1] + y * 0.17) * 0.5;
        }
        egeo.getAttribute('position').needsUpdate = true;
      }
      // 빛 웅덩이·빛줄기가 아주 천천히 숨쉬듯 흔들린다 (가짜 빛이 살아 있게)
      pools.material.opacity = 0.92 + Math.sin(time * 1.7) * 0.05;
      windowLight?.update(time);
    },
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
    },
  };
}
