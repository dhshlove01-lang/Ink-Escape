import * as THREE from 'three';

// 궁전 왕좌 앞 계단 (2026-11-30 사용자 "계단은 코드로" — TRELLIS 모델은 카펫·옆면에 구멍이 있었다).
// 모양만 안다 (SRP): 게임 상태·충돌은 모른다. 충돌·밟고 오르기는 맵 데이터(maps.js buildPalace 의 stairs: ramp)가 맡는다.
// 크기·방향은 그 경사 판정과 같다: 폭(X) 3.34m · 깊이(Z) 4.2m · 맨 위 1.1m, 앞(+Z)이 낮고 뒤(-Z, 왕좌 쪽)가 높다.
// 짙은 보라 돌 계단 + 가운데 진홍 카펫(금색 테) + 양옆 돌 난간벽과 금색 손잡이 — 예전 TRELLIS 모델과 같은 색 구성.

const W = 3.34; // 폭
const D = 4.2; // 깊이 (앞 → 뒤)
const H = 1.1; // 맨 위 높이
const STEPS = 6;
const SIDE = 0.26; // 양옆 난간벽 두께
const WALL_UP = 0.32; // 난간벽이 디딤판보다 높은 정도
const CARPET_W = 1.9;
const COLOR = { stone: 0x3b2f4a, stoneDark: 0x2a2236, carpet: 0x8c1426, gold: 0xc9a24a };

export function createThroneStairsModel() {
  const g = new THREE.Group();
  g.name = 'throneStairs';
  const mat = {
    stone: new THREE.MeshStandardMaterial({ color: COLOR.stone, roughness: 0.82, metalness: 0 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: COLOR.stoneDark, roughness: 0.9, metalness: 0 }),
    carpet: new THREE.MeshStandardMaterial({ color: COLOR.carpet, roughness: 0.95, metalness: 0 }),
    gold: new THREE.MeshStandardMaterial({ color: COLOR.gold, roughness: 0.38, metalness: 0.55 }),
  };
  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };

  const run = D / STEPS; // 디딤판 깊이
  const rise = H / STEPS; // 한 칸 높이
  const inner = W - SIDE * 2;
  for (let i = 0; i < STEPS; i++) {
    const top = rise * (i + 1);
    const zFront = D / 2 - run * i; // 이 칸의 앞 가장자리 (+Z 가 앞)
    const zc = zFront - run / 2;
    // 돌 디딤판: 바닥부터 이 칸 높이까지 꽉 찬 덩어리 (뒤로 갈수록 높다)
    box(inner, top, run, i % 2 ? mat.stone : mat.stoneDark, 0, top / 2, zc);
    // 카펫: 디딤판 위 + 앞면(챌판)
    box(CARPET_W, 0.025, run, mat.carpet, 0, top + 0.0125, zc);
    box(CARPET_W, rise, 0.025, mat.carpet, 0, top - rise / 2, zFront + 0.0125);
    // 카펫 양쪽 금색 테 + 디딤판 앞 모서리 금색 띠
    for (const s of [-1, 1]) box(0.06, 0.03, run, mat.gold, s * (CARPET_W / 2 + 0.03), top + 0.015, zc);
    box(CARPET_W + 0.12, 0.035, 0.05, mat.gold, 0, top + 0.02, zFront - 0.01);
  }

  // 양옆 난간벽: 칸마다 디딤판보다 WALL_UP 높은 돌 블록 (계단 모양을 따라 올라간다) + 위에 금색 손잡이
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - SIDE / 2);
    for (let i = 0; i < STEPS; i++) {
      const top = rise * (i + 1) + WALL_UP;
      const zc = D / 2 - run * i - run / 2;
      box(SIDE, top, run, mat.stoneDark, x, top / 2, zc);
    }
    // 손잡이: 첫 칸 위에서 맨 위 칸까지 비스듬히 (금색 원기둥)
    const a = new THREE.Vector3(x, rise + WALL_UP + 0.08, D / 2 - run / 2);
    const b = new THREE.Vector3(x, H + WALL_UP + 0.08, -D / 2 + run / 2);
    const len = a.distanceTo(b);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 12), mat.gold);
    rail.position.copy(a).add(b).multiplyScalar(0.5);
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    rail.castShadow = true;
    g.add(rail);
    // 앞·뒤 기둥 머리 (금색 공)
    for (const p of [a, b]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat.gold);
      knob.position.copy(p).add(new THREE.Vector3(0, 0.06, 0));
      g.add(knob);
    }
  }
  return g;
}
