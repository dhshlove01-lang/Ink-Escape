import * as THREE from 'three';
import { glowTexture } from './DungeonKit.js';
import { FLAMES } from '../../config/flames.js';
import { MODEL_DEFS } from '../../config/models.js';

// 불꽃 하나하나 작게 (2026-11-30 사용자 — 샹들리에에서 시작해 촛대·양초로 넓힘).
// 소품 자리(holder)의 모델 이름으로 config/flames.js 표를 찾아, 불 붙는 끝마다
// 작은 불꽃 스프라이트(가산, 위아래로 길쭉) + 아주 작은 빛무리를 놓는다. 진짜 조명은 늘리지 않는다(성능).
// 살랑거림은 그릴 때(onBeforeRender) 크기만 흔든다 — 업데이트 루프 없음.

let mats = null;
function materials() {
  if (mats) return mats;
  const flameTex = glowTexture('rgba(255,252,236,1)', 'rgba(255,214,120,0.75)', 'rgba(255,150,60,0)');
  const haloTex = glowTexture('rgba(255,248,222,1)', 'rgba(255,222,150,0.42)', 'rgba(255,196,120,0)'); // 노랑~연주황 (2026-11-29: 진한 주황 X)
  mats = {
    flame: new THREE.SpriteMaterial({ map: flameTex, color: 0xfff0c8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    halo: new Map(), // 빛무리 투명도마다 하나
    haloTex,
  };
  return mats;
}
function haloMat(opacity) {
  const m = materials();
  if (!m.halo.has(opacity)) {
    m.halo.set(opacity, new THREE.SpriteMaterial({ map: m.haloTex, color: 0xffe6b8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
  }
  return m.halo.get(opacity);
}

export function hasFlames(modelName) {
  return !!FLAMES[modelName];
}

// holder: 자리 잡은 소품 Group (position·rotation.y 가 정해진 뒤에 부른다)
export function addFlames(scene, holder, modelName) {
  const def = FLAMES[modelName];
  if (!def) return;
  const size = MODEL_DEFS[modelName]?.size ?? 1;
  const ry = holder.rotation.y || 0;
  const c = Math.cos(ry), s = Math.sin(ry);
  def.tips.forEach(([x, y, z], i) => {
    // 모델 좌표 → 월드 (y 축 회전만)
    const lx = x * size, lz = z * size;
    const at = new THREE.Vector3(
      holder.position.x + lx * c + lz * s,
      holder.position.y + y * size + def.lift,
      holder.position.z - lx * s + lz * c,
    );
    addFlameAt(scene, at, def, i * 1.7 + holder.position.x * 0.31 + holder.position.z * 0.17);
  });
}

// 불꽃 하나 (+ 빛무리) 를 월드 자리 at 에. def: { flame: [폭, 높이], halo, haloOpacity } — 벽 횃불도 같은 모양으로 (2026-12-02)
export function addFlameAt(scene, at, def, seed = 0) {
  const [fw, fh] = def.flame;
  const flame = new THREE.Sprite(materials().flame);
  flame.scale.set(fw, fh, 1);
  flame.position.copy(at);
  const halo = new THREE.Sprite(haloMat(def.haloOpacity));
  halo.scale.setScalar(def.halo);
  halo.position.copy(at).add(new THREE.Vector3(0, fh * 0.1, 0));
  flame.onBeforeRender = () => {
    const t = performance.now() / 1000;
    const k = 1 + Math.sin(t * 9 + seed) * 0.08 + Math.sin(t * 23 + seed * 2) * 0.05;
    flame.scale.set(fw * (2 - k), fh * k, 1);
  };
  for (const o of [flame, halo]) {
    o.userData.noInk = true;
    scene.add(o);
  }
  return { flame, halo };
}
