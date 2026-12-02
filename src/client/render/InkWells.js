import * as THREE from 'three';
import { placeModel } from './MapModels.js';
import { glowTexture } from './DungeonKit.js';

// 잉크병 3D (2026-11-30 사용자 기획): 기존 prop_inkbottle 모델 + 작고 은은한 빨간 오로라(효과만, 진짜 조명 아님).
//  - 자라는 중: 작게 나타나 growSec 동안 커진다 (새 모델·애니메이션 없이 크기로만)
//  - 플레이어 화면: 오로라는 가까이(auraDist) 와야, 벽에 가리지 않을 때만 보인다 — 너무 티 나면 찾는 재미가 없어서
//  - 술래 화면(seeAll): 자기 병이라 늘 보인다
// 게임 상태는 session.wells 만 읽는다 (SRP).

const MODEL = 'prop_inkbottle';
const SIZE = 1.35; // models.js 크기(0.6m) 에 곱함 → 약 0.8m (멀리서도 알아보게, 사용자 "크기는 적당히")

let shared = null;
function parts() {
  if (shared) return shared;
  const glow = glowTexture('rgba(255,90,90,0.9)', 'rgba(220,30,50,0.35)', 'rgba(160,0,30,0)');
  shared = {
    aura: new THREE.SpriteMaterial({ map: glow, color: 0xff3a4a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }),
    ringGeo: new THREE.PlaneGeometry(2.2, 2.2), // 바닥에 부드럽게 번지는 빛 (가장자리 없는 그라데이션 — 사용자: 은은하게)
    floorTex: glow,
    fallback: () => new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.5, 12).translate(0, 0.25, 0), new THREE.MeshLambertMaterial({ color: 0x2a1c44 })),
  };
  return shared;
}

export class InkWells {
  constructor({ scene, session, balance, seeAll = false }) {
    this.scene = scene;
    this.session = session;
    this.b = balance;
    this.seeAll = seeAll;
    this.items = new Map(); // id → { group, model, aura, ring, seed }
  }

  make(id, w) {
    const p = parts();
    const group = new THREE.Group();
    group.position.set(w.x, 0, w.z);
    const model = placeModel(MODEL, { fallback: p.fallback() });
    model.rotation.y = (id * 2.399) % (Math.PI * 2);
    const aura = new THREE.Sprite(p.aura.clone());
    aura.scale.setScalar(1.6);
    aura.position.y = 0.55;
    const ring = new THREE.Mesh(p.ringGeo, new THREE.MeshBasicMaterial({ map: p.floorTex, color: 0xff3040, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.userData.noCast = true;
    group.add(model, aura, ring);
    this.scene.add(group);
    return { group, model, aura, ring, seed: id * 1.37 };
  }

  update(time, camera) {
    const S = this.session;
    for (const [id, w] of S.wells) if (!this.items.has(id)) this.items.set(id, this.make(id, w));
    for (const [id, it] of this.items) {
      if (S.wells.has(id)) continue;
      this.scene.remove(it.group);
      it.aura.material.dispose();
      it.ring.material.dispose();
      this.items.delete(id);
    }
    const ib = this.b.inkwell;
    const cam = camera?.position;
    for (const [id, it] of this.items) {
      const w = S.wells.get(id);
      const g = S.wellGrowth(w, ib.growSec);
      it.model.scale.setScalar(SIZE * (0.3 + 0.7 * g)); // 자라는 중엔 작게
      // 오로라: 술래는 늘, 플레이어는 가까이 + 벽·소품(낮은 것도, 12-02 B안)에 안 가릴 때만. 멀수록 흐리게
      let k = 1;
      if (!this.seeAll && cam) {
        const d = Math.hypot(cam.x - w.x, cam.z - w.z);
        k = d > ib.auraDist || !S.map.sightLine(cam.x, cam.y, cam.z, w.x, ib.wellH, w.z, ib.lowPropH) ? 0 : 1 - (d / ib.auraDist) ** 2;
      }
      const pulse = 0.75 + Math.sin(time * 2.2 + it.seed) * 0.25;
      it.aura.visible = it.ring.visible = k > 0.01;
      it.aura.material.opacity = 0.3 * k * pulse * (0.5 + 0.5 * g);
      it.ring.material.opacity = 0.32 * k * pulse;
      it.aura.position.y = 0.45 + Math.sin(time * 1.3 + it.seed) * 0.08;
    }
  }

  dispose() {
    for (const it of this.items.values()) this.scene.remove(it.group);
    this.items.clear();
  }
}
