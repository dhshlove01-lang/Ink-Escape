import * as THREE from 'three';

// 마카롱 하나 (2026-11-30 미술실 "거대 나라": 케이크를 빙 돌아 오르는 계단 = 마카롱 쌓은 기둥).
// 모양만 안다 (SRP): 높이·자리·부딪힘은 맵 데이터(maps.js buildArtRoom 의 macaron 소품)가 맡는다.
// 지름 1, 높이 약 0.46. 껍질 재질은 userData.shell — 놓는 쪽(PalaceBuilder)이 기둥마다 색을 바꾼다.

const SHELL = 0xf6b6c8; // 기본 분홍 (놓을 때 바뀜)
const CREAM = 0xfff4e6;

export function createMacaronModel() {
  const g = new THREE.Group();
  g.name = 'macaron';
  const shell = new THREE.MeshStandardMaterial({ color: SHELL, roughness: 0.75, metalness: 0 });
  shell.userData.shell = true;
  const foot = new THREE.MeshStandardMaterial({ color: SHELL, roughness: 0.95, metalness: 0 });
  foot.userData.shell = true;
  const cream = new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.6, metalness: 0 });
  const add = (geo, mat, y, flip = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    if (flip) m.rotation.x = Math.PI;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  // 껍질: 반구를 납작하게 (아래 껍질은 뒤집어서)
  const dome = new THREE.SphereGeometry(0.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 1);
  // 껍질 아래 오돌토돌한 "발" (조금 넓은 낮은 원기둥)
  const ruff = new THREE.CylinderGeometry(0.505, 0.49, 0.05, 32);
  // 아래 껍질: 바닥 평평 (원판) + 발 + 뒤집힌 반구 대신 낮은 원기둥으로 받침 → 쌓았을 때 흔들려 보이지 않게
  add(new THREE.CylinderGeometry(0.48, 0.44, 0.1, 32), shell, 0.05);
  add(ruff, foot, 0.125);
  add(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 32), cream, 0.195); // 크림
  add(ruff, foot, 0.265);
  add(dome, shell, 0.29); // 위 껍질
  return g;
}
