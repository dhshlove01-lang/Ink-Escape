import * as THREE from 'three';

// 1인칭 손·총(뷰모델 층)의 조명·반사를 지금 맵 테마에 맞춘다 (2026-11-29 사용자: "총 재질 고쳐줘").
// 예전엔 뷰모델 조명이 맵과 무관한 고정 흰빛이라 총이 전장에서 떠 보였다.
//  · 조명: 테마의 반구광(하늘·바닥 색)·키 빛·림 색을 따라간다 (세기는 뷰모델용으로 따로)
//  · 반사: 테마 색으로 만든 작은 환경(위는 밤하늘, 아래는 돌바닥, 따뜻한 샹들리에·보라 창빛 판) → PMREM 환경맵
//    금속 부분은 이 환경을 비춰 굴곡(노멀맵)이 읽힌다
// 숫자는 겉모습(조명 세기)이라 여기 둔다 — 게임 수치가 아님.

const LOOK = {
  hemi: 1.5, // 반구광 세기
  key: 2.4, // 위·왼쪽 앞에서 오는 주 빛
  keyWhite: 0.55, // 키 빛 색을 흰색 쪽으로 섞는 정도 (테마 키 빛이 너무 푸르면 총이 파래진다)
  rim: 1.3, // 뒤에서 오는 테두리 빛
  envSky: 0.55, // 환경 하늘 밝기
  envGround: 0.25,
  envWarm: 6, // 샹들리에 판 밝기 (HDR — 반사 하이라이트)
  envShaft: 3, // 보라 창빛 판 밝기
};

export function applyViewmodelLook(weapon, renderer, theme) {
  const scene = weapon.vmScene;
  for (const o of [...scene.children]) if (o.isLight) scene.remove(o);
  const hemi = new THREE.HemisphereLight(theme.hemi?.sky ?? 0x9a88c8, theme.hemi?.ground ?? 0x4a3428, LOOK.hemi);
  const keyCol = new THREE.Color(theme.key?.color ?? 0xffe2c4).lerp(new THREE.Color(0xffffff), LOOK.keyWhite);
  const key = new THREE.DirectionalLight(keyCol, LOOK.key);
  key.position.set(-0.5, 1.1, 1.4);
  const rim = new THREE.DirectionalLight(theme.rim?.color ?? 0x9fd0ff, LOOK.rim);
  rim.position.set(0.9, 0.2, -1);
  scene.add(hemi, key, rim);

  weapon.envRT?.dispose();
  weapon.envRT = buildEnvironment(renderer, theme);
  scene.environment = weapon.envRT.texture;
}

function buildEnvironment(renderer, theme) {
  const env = new THREE.Scene();
  // 하늘(위)~바닥(아래) 그라데이션 구 (안쪽 면)
  const sky = new THREE.Color(theme.hemi?.sky ?? 0x9a88c8).multiplyScalar(LOOK.envSky);
  const ground = new THREE.Color(theme.hemi?.ground ?? 0x4a3428).multiplyScalar(LOOK.envGround);
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const pos = geo.attributes.position;
  const col = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.smoothstep(pos.getY(i) / 10, -0.4, 0.6);
    c.copy(ground).lerp(sky, t);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // 밝은 판: 위쪽 따뜻한 샹들리에, 옆쪽 보라 창빛
  const L = theme.light || {};
  const panel = (color, k, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(L.pool ?? theme.torch ?? 0xffc27a, LOOK.envWarm, 4, 2, -2, 7, 3);
  panel(L.shaft ?? 0xb060ff, LOOK.envShaft, 2.5, 5, 7, 2, -3);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.03);
  pm.dispose();
  env.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return rt;
}
