import * as THREE from 'three';
import { glowTexture } from './DungeonKit.js';

// 창으로 드는 가짜 빛 (2026-11-30 PalaceAtmosphere 에서 빼냄 — 궁전 스테인드글라스 · 미술실 햇살 창이 같이 쓴다).
//  · 빛줄기 = 창 유리 직사각형을 빛 방향으로 바닥까지 밀어낸 기둥(가로 판 4 + 세로 판 4, 옆에서 볼수록 투명)
//  · 바닥에 창 모양(창살 무늬) 빛 + 그 둘레에 옅게 번진 빛
// 진짜 조명 아님 (가산 합성 판 — 그리기 3번).
//   opts: { kinds: 맵 소품 kind 목록, win: { yB, yT, hw } 유리 아래·위 높이와 반폭(m),
//           color, shaftAlpha: [바깥 판, 안쪽 판], patchAlpha, poolAlpha, slope(빛이 1m 내려올 때 들어오는 거리), offset(벽에서 띄움),
//           spread(바닥에서 넓어지는 비율, 기본 0.6), fade(바닥 쪽 옅어짐, 기본 0.92) }

// 정점 4개짜리 판 하나를 합치기 (색·투명도는 정점마다)
export function quad(g, cx, cy, cz, ax, ay, az, bx, by, bz, rgba) {
  const p = [
    [cx - ax - bx, cy - ay - by, cz - az - bz],
    [cx + ax - bx, cy + ay - by, cz + az - bz],
    [cx + ax + bx, cy + ay + by, cz + az + bz],
    [cx - ax + bx, cy - ay + by, cz - az + bz],
  ];
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < 4; i++) {
    g.pos.push(p[i][0], p[i][1], p[i][2]);
    g.uv.push(uv[i][0], uv[i][1]);
    g.col.push(rgba[0], rgba[1], rgba[2], rgba[3]);
  }
  const k = g.n;
  g.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  g.n += 4;
}

export function geometry(g, withUv) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  if (withUv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  if (g.nrm) geo.setAttribute('aPlaneN', new THREE.Float32BufferAttribute(g.nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 4));
  geo.setIndex(g.idx);
  return geo;
}

export const rgbOf = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};

// 가산 판 재질 (공통)
export function additive(map, extra = {}) {
  return new THREE.MeshBasicMaterial({
    map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...extra,
  });
}

// 빛줄기 알파 텍스처 (2026-11-28 보완): 가로는 가장자리로, 세로는 바닥에 닿기 전에 옅어진다.
// fade = 바닥 쪽에서 줄어드는 비율 (예전 궁전 0.7 → 2026-11-30 모든 창 0.92)
const shaftTexs = new Map();
function shaftTexture(fade = 0.7) {
  if (shaftTexs.has(fade)) return shaftTexs.get(fade);
  const W = 64, H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const img = canvas.getContext('2d').createImageData(W, H);
  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1); // 0 = 창(위), 1 = 바닥(아래)
    const vf = ss(0, 0.06, v) * (1 - fade * ss(0.15, 1, v)); // 창에서 가장 밝고, 바닥 쪽으로 옅어지되 닿기는 한다 (2026-11-29 2차)
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      // 가운데가 밝고 가장자리는 아주 천천히 사라진다 + 옅은 먼지 결
      const uf = Math.min(1, Math.sin(Math.PI * u) * 2.2) ** 1.5 * (0.85 + 0.15 * Math.sin(u * 19 + v * 3) * Math.sin(u * 7.3 + 1.1));
      const i = (y * W + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(255 * vf * uf);
    }
  }
  canvas.getContext('2d').putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  shaftTexs.set(fade, tex);
  return tex;
}

// 바닥에 비친 창: 가장자리가 흐린 직사각형 + 창살(세로 1 · 가로 2) 그림자
let patchTex = null;
function windowPatchTexture() {
  if (patchTex) return patchTex;
  const W = 64, H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const img = canvas.getContext('2d').createImageData(W, H);
  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const bar = (x, c, w) => 1 - 0.75 * (1 - ss(w * 0.4, w, Math.abs(x - c)));
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      // 가장자리를 넓게 흐려 바닥에 번지듯 (2026-11-29 사용자), 창살은 옅게
      const edge = ss(0, 0.38, u) * ss(0, 0.38, 1 - u) * ss(0, 0.3, v) * ss(0, 0.3, 1 - v);
      const bars = 1 - 0.45 * (1 - bar(u, 0.5, 0.07) * bar(v, 0.34, 0.05) * bar(v, 0.67, 0.05));
      const i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(255 * edge * bars);
    }
  }
  canvas.getContext('2d').putImageData(img, 0, 0);
  patchTex = new THREE.CanvasTexture(canvas);
  return patchTex;
}

export function buildWindowLight(group, map, opts) {
  const { kinds, win, color, shaftAlpha = [0.04, 0.03], patchAlpha = 0.13, poolAlpha = 0.035, slope = 0.85, offset = 0.15, spread = 0.6, fade = 0.92 } = opts;
  // 2026-11-30 사용자: 창에서 바닥으로 갈수록 빛이 넓고 옅게 — **모든 창 공통**(궁전·미술실). spread = 바닥에서 단면이 창보다 넓어지는 비율, fade = 바닥 쪽 옅어짐
  // 2026-11-30 사용자: 바닥 빛이 너무 강함(번쩍임) → 바닥 창 모양 빛·둘레 빛 절반 (0.26·0.07 → 0.13·0.035)
  const W = 1 + spread;
  const col = rgbOf(color);
  const S = { pos: [], uv: [], col: [], idx: [], nrm: [], n: 0 };
  const F = { pos: [], uv: [], col: [], idx: [], n: 0 };
  const P = { pos: [], uv: [], col: [], idx: [], n: 0 };
  let C1 = null; // 창 가운데를 바닥에 내린 점 (넓히기 중심)
  const toFloor = (P0, d) => {
    const Q = P0.clone().addScaledVector(d, P0.y);
    return W === 1 ? Q : Q.sub(C1).multiplyScalar(W).add(C1);
  };
  const sheet = (A, B, d, alpha, n) => {
    // 선분 AB 를 빛 방향 d 로 바닥(y=0)까지 밀어낸 판 (spread 면 바닥 쪽이 넓다). v=0 창, v=1 바닥
    const A1 = toFloor(A, d), B1 = toFloor(B, d);
    const k = S.n;
    for (const v of [A, B, B1, A1]) {
      S.pos.push(v.x, v.y, v.z);
      S.col.push(col[0], col[1], col[2], alpha);
      S.nrm.push(n.x, n.y, n.z);
    }
    S.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    S.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    S.n += 4;
  };
  for (const p of map.props) {
    if (!kinds.includes(p.kind) || p.upper) continue; // upper: 1인칭에만 보이는 창(궁전 네모 방) — 술래 화면에 빛줄기만 떠 있지 않게
    const a = -(p.ry || 0);
    const nx = -Math.sin(a), nz = Math.cos(a); // 방 안쪽
    const across = new THREE.Vector3(nz, 0, -nx); // 벽을 따라 (창 너비)
    const up = new THREE.Vector3(0, 1, 0);
    const base = new THREE.Vector3(p.x + nx * offset, 0, p.z + nz * offset);
    const d = new THREE.Vector3(nx * slope, -1, nz * slope); // y 1m 당
    const at = (u, y) => base.clone().addScaledVector(across, u * win.hw).addScaledVector(up, y);
    const lerpY = (k) => win.yB + (win.yT - win.yB) * k;
    const C = at(0, (win.yB + win.yT) / 2);
    C1 = C.clone().addScaledVector(d, C.y);
    for (const k of [0, 0.33, 0.66, 1]) {
      const A = at(-1, lerpY(k)), B = at(1, lerpY(k));
      sheet(A, B, d, k === 0 || k === 1 ? shaftAlpha[0] : shaftAlpha[1], new THREE.Vector3().crossVectors(across, d).normalize());
    }
    for (const u of [-1, -0.33, 0.33, 1]) {
      const A = at(u, win.yB), B = at(u, win.yT);
      sheet(A, B, d, Math.abs(u) === 1 ? shaftAlpha[0] : shaftAlpha[1], new THREE.Vector3().crossVectors(up, d).normalize());
    }
    // 바닥에 비친 창 (창 모서리를 빛 방향으로 바닥에 내린 자리보다 조금 넓게) + 그 둘레에 옅게 번진 빛
    const SPREAD = 1.35;
    const fp0 = [at(-SPREAD, win.yB - 0.6), at(SPREAD, win.yB - 0.6), at(SPREAD, win.yT + 0.6), at(-SPREAD, win.yT + 0.6)];
    const fp = fp0.map((v) => toFloor(v, d).setY(0.03));
    const mid = at(0, (win.yB + win.yT) / 2);
    mid.addScaledVector(d, mid.y);
    const r = 4.2 * Math.max(1, win.hw / 1.05) * W;
    quad(P, mid.x, 0.02, mid.z, r, 0, 0, 0, 0, r, [...col, poolAlpha]);
    const k = F.n;
    for (const v of fp) {
      F.pos.push(v.x, v.y, v.z);
      F.col.push(col[0], col[1], col[2], patchAlpha);
    }
    F.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    F.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    F.n += 4;
  }
  if (!S.n) return null;

  const pools = new THREE.Mesh(geometry(P, true), additive(glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)')));
  pools.renderOrder = 2;
  const shafts = new THREE.Mesh(geometry(S, true), additive(shaftTexture(fade)));
  // 판을 모서리 쪽에서 볼수록 흐리게 (|법선·시선|) — 납작한 판이 선·띠로 보이지 않게
  shafts.material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPlaneN;\nvarying float vFace;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFace = abs(dot(normalize(mat3(modelMatrix) * aPlaneN), normalize(cameraPosition - wp)));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFace;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= smoothstep(0.08, 0.7, vFace);');
  };
  shafts.renderOrder = 3;
  const patch = new THREE.Mesh(geometry(F, true), additive(windowPatchTexture(), { polygonOffset: true, polygonOffsetFactor: -2 }));
  patch.renderOrder = 2;
  for (const m of [pools, shafts, patch]) {
    m.userData.noInk = true;
    group.add(m);
  }
  return {
    update(time) {
      shafts.material.opacity = 0.95 + Math.sin(time * 1.3 + 1.2) * 0.05; // 아주 천천히 숨쉬듯
    },
  };
}
