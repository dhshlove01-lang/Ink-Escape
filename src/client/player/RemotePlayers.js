import * as THREE from 'three';
import { PSTATE, STATUS_BIT, speciesOf, playerColor } from '../../shared/protocol.js';
import { createAnimalModel, ANIMAL_LOOK } from '../render/AnimalModels.js';
import { texture, img } from '../render/Images.js';
import { tintedHatImage } from '../render/HatTint.js';
import { nameFont, onFontReady } from '../ui/canvasFont.js';

// 다른 플레이어(동물)와 시체 표시.

function nameSprite(text, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  const font = nameFont(30); // 닉네임 = 아무 언어 — 중·일 글자 조각이 늦게 오면 다시 그림
  const draw = () => {
    g.clearRect(0, 0, c.width, c.height);
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(0,0,0,0.8)';
    g.strokeText(text, 128, 32);
    g.fillStyle = color;
    g.fillText(text, 128, 32);
  };
  draw();
  const t = new THREE.CanvasTexture(c);
  onFontReady(30, text, () => {
    draw();
    t.needsUpdate = true;
  });
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(1.6, 0.4, 1);
  return s;
}

const MARKER = { inner: 0.62, outer: 0.82, lift: 0.04 }; // 술래 화면 색 동그라미 (m)

// 쓰러짐 종이 그림: 종마다 한 장(ko.<종>) — 플레이어 토끼는 모자·목도리를 그 사람 색으로 (2026-12-01)
const koCache = new Map();
function koTexture(kind) {
  const sp = speciesOf(kind), pc = playerColor(kind);
  if (!pc) return texture('ko.' + sp);
  if (koCache.has(kind)) return koCache.get(kind);
  const im = img('ko.' + sp);
  if (!im) return null;
  const t = new THREE.CanvasTexture(tintedHatImage(im, pc.hex));
  t.colorSpace = THREE.SRGBColorSpace;
  koCache.set(kind, t);
  return t;
}

const _mid = new THREE.Vector3();

export class RemotePlayers {
  // skipId: 그리지 않을 플레이어 (1인칭의 내 몸). 술래 카메라는 null → 모두 그림
  // markers: 술래 화면 — 플레이어 발밑에 그 색(1P 빨강…) 동그라미, 몸과 같은 좌표로 매 프레임 옮겨 늘 가운데 (2026-12-01 사용자)
  constructor({ scene, session, skipId = null, effects = null, markers = false }) {
    this.scene = scene;
    this.session = session;
    this.effects = effects; // 쓰러질 때 펑 (Effects.poof)
    this.items = new Map();
    for (const p of session.roster.players) {
      if (p.id === skipId) continue;
      const model = createAnimalModel(p.animal);
      const tag = nameSprite(p.name, ANIMAL_LOOK[p.animal]?.label || '#fff');
      tag.position.y = 1.85;
      model.add(tag);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.1, 32),
        new THREE.MeshBasicMaterial({ color: 0xff4050, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      scene.add(model, ring);
      const pc = playerColor(p.animal);
      let marker = null;
      if (markers && pc) {
        marker = new THREE.Mesh(
          new THREE.RingGeometry(MARKER.inner, MARKER.outer, 48),
          new THREE.MeshBasicMaterial({ color: pc.hex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
        );
        marker.rotation.x = -Math.PI / 2;
        marker.renderOrder = 3;
        marker.userData.noCast = true;
        scene.add(marker);
      }
      this.items.set(p.id, { model, ring, marker, tag, animal: p.animal, lastX: 0, lastZ: 0, t: Math.random() * 5 });
    }
  }

  update(dt, time) {
    for (const [id, it] of this.items) {
      const p = this.session.playerPos(id);
      if (!p) continue;
      const m = it.model;
      m.visible = p.st === PSTATE.ALIVE || p.st === PSTATE.DEAD;
      it.ring.visible = p.st === PSTATE.DEAD && p.revIn >= 0;
      if (it.marker) {
        // 색 동그라미: 살아 있는 동안 몸과 똑같은 x·z (발 높이 살짝 위) — 보간된 같은 좌표라 늘 가운데
        it.marker.visible = p.st === PSTATE.ALIVE;
        it.marker.position.set(p.x, (p.y || 0) + MARKER.lift, p.z);
      }
      if (!m.visible) {
        if (it.down) this.standUp(it); // 탈출·나감: 종이 그림도 치운다
        continue;
      }
      m.position.set(p.x, p.y, p.z);
      if (p.st === PSTATE.DEAD) {
        // 쓰러짐 (2026-12-01 사용자): 몸 전체가 펑 → 전신 종이 그림이 서 있다가 뒤로 팔랑 넘어가 바닥에 눕는다.
        // 그림이 없으면(못 불러옴) 예전처럼 3D 몸을 옆으로 눕힌다
        if (!it.down) this.knockDown(it, p);
        if (it.card) {
          m.visible = false;
          this.fallCard(it, p, dt);
        } else {
          m.rotation.set(0, p.yaw, Math.PI / 2);
          m.position.y = 0.55;
        }
        it.ring.position.set(p.x, (p.y || 0) + 0.05, p.z);
        const ready = p.revIn === 0;
        it.ring.material.color.set(ready ? 0x5dff9a : 0xff4050);
        it.ring.material.opacity = ready ? 0.6 + Math.sin(time * 6) * 0.3 : 0.5;
        it.tag.visible = false;
        continue;
      }
      if (it.down) this.standUp(it); // 살아나면 연출 없이 바로 3D 로 (사용자)
      it.tag.visible = !(p.bits & STATUS_BIT.AFK);
      const moved = Math.hypot(p.x - it.lastX, p.z - it.lastZ) / Math.max(dt, 1e-3);
      it.lastX = p.x;
      it.lastZ = p.z;
      it.t += dt * (moved > 0.5 ? 10 : 2);
      // 2026-11-27: 애니메이션이 있는 GLB 캐릭터는 달리기/걷기 클립 + 총 든 자세를 rig 가 맡는다.
      // (그전에는 몸 전체를 흔드는 방식이라 그냥 달리는 것처럼 보였다)
      const rig = m.userData.rig;
      if (rig) {
        rig.update(dt, moved);
        m.rotation.set(0, p.yaw, 0);
        m.position.y = p.y;
      } else {
        m.rotation.set(0, p.yaw, moved > 0.5 ? Math.sin(it.t) * 0.12 : 0);
        m.position.y = p.y + (moved > 0.5 ? Math.abs(Math.sin(it.t)) * 0.08 : 0);
      }
      m.visible = !(p.bits & STATUS_BIT.INVULN) || Math.floor(time * 10) % 2 === 0;
    }
  }

  // 쓰러지는 순간: 펑 + 종이 그림 카드 (카드 = 발을 축으로 넘어가는 판, 앞면이 바라보던 쪽)
  knockDown(it, p) {
    it.down = true;
    it.fallT = 0;
    const h = it.height || (it.height = Math.max(1.2, new THREE.Box3().setFromObject(it.model).getSize(new THREE.Vector3()).y || 1.7));
    this.effects?.poof(p.x, p.z, h);
    const tex = koTexture(it.animal);
    if (!tex) return;
    if (!it.card) {
      const a = tex.image.width / tex.image.height;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(h * a, h).translate(0, h / 2, 0), // 아래 끝(발)이 축
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }),
      );
      plane.userData.noCast = true;
      it.card = new THREE.Group();
      it.card.add(plane);
      this.scene.add(it.card);
    }
    it.card.visible = true;
  }

  // 0~FALL초: 서 있다가 뒤로 넘어감(점점 빠르게) → 바닥에서 살짝 튀었다 멈춤
  fallCard(it, p, dt) {
    const FALL = 0.55, STAND = 0.18; // 펑 연기 속에서 잠깐 서 있다가
    it.fallT += dt;
    const t = Math.max(0, it.fallT - STAND);
    let ang;
    if (t < FALL) ang = (t / FALL) ** 2 * (Math.PI / 2);
    else {
      const b = t - FALL; // 튀기
      ang = Math.PI / 2 - Math.abs(Math.sin(b * 14)) * 0.18 * Math.max(0, 1 - b * 3);
    }
    const c = it.card;
    c.rotation.set(0, 0, 0);
    c.rotateY(p.yaw + Math.PI); // 앞면이 바라보던 쪽 (모델 앞 = -Z)
    c.rotateX(-ang); // 뒤로 넘어감 → 앞면(그림)이 하늘을 본다
    // 발 축을 넘어가는 만큼 뒤로 당겨, 누운 카드의 가운데가 쓰러진 자리(부활 고리 중심)에 오게 (2026-12-02 사용자: 고리 밖으로 쓰러짐)
    const mid = _mid.set(0, it.height / 2, 0).applyQuaternion(c.quaternion);
    c.position.set(p.x - mid.x, (p.y || 0) + 0.03, p.z - mid.z);
  }

  standUp(it) {
    it.down = false;
    if (it.card) it.card.visible = false;
  }

  // 부활 가능한 시체 (가장 가까운 것 찾기용)
  corpses() {
    const out = [];
    for (const id of this.items.keys()) {
      const p = this.session.latest?._p.get(id);
      if (p && p.st === PSTATE.DEAD && p.revIn >= 0) out.push({ id, x: p.x, z: p.z, revIn: p.revIn, prog: p.prog });
    }
    return out;
  }

  get(id) {
    return this.items.get(id);
  }

  // 남이 쏜 총구 불꽃 위치: 그 사람이 1인칭으로 보낸 총구(e.a)는 1인칭 총 기준이라 3인칭 캐릭터가 든 총과 어긋난다 (2026-11-30 사용자)
  //  → 내 화면의 그 캐릭터가 든 총의 총구(-Z 끝) 월드 좌표. 총이 아직 없으면(불러오는 중·공 조합 모델) null
  muzzleOf(id) {
    const it = this.items.get(id);
    const gun = it?.model.visible ? it.model.userData.gun : null;
    if (!gun || !gun.children.length) return null;
    if (!gun.userData.muzzleLocal || gun.userData.muzzleFor !== gun.children[0]) {
      // 총 모양이 바뀌면(임시 → GLB) 다시 잰다. 총 자신의 좌표계에서 상자의 -Z 면 가운데 = 총구
      const inv = new THREE.Matrix4().copy(gun.matrixWorld).invert();
      const box = new THREE.Box3();
      gun.updateWorldMatrix(true, true);
      gun.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
      });
      if (box.isEmpty()) return null;
      gun.userData.muzzleLocal = new THREE.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.min.z);
      gun.userData.muzzleFor = gun.children[0];
    }
    gun.updateWorldMatrix(true, false);
    return gun.userData.muzzleLocal.clone().applyMatrix4(gun.matrixWorld);
  }
}
