import * as THREE from 'three';
import { WALL_H } from '../../shared/map/GameMap.js';
import { canvasTex } from './DungeonKit.js';
import { placeModel } from './MapModels.js';

// 빛기둥 높이(m) — 천장 없는 술래 탑뷰에선 하늘까지 보이게 넉넉히 (1인칭은 천장이 가린다)
const BEAM_H = 60;
// [폭(m), 진하기]: 가운데 줄기 + 넓게 번지는 빛
const BEAM_LAYERS = [[1.1, 0.75], [3.6, 0.32]];
const _wp = new THREE.Vector3();

// 보급 상자 3D: GLB 보급 상자(회복 상자는 crate_heal) + 위로 솟는 빛기둥. 떨어지면서 쿵. GLB 가 없으면 나무 상자 도형.
const MODEL = { supply: 'crate_supply', heal: 'crate_heal' };
const BEAM_COLOR = { supply: 0xffd27a, heal: 0x8dffb0 };
// 내가 이미 연 상자는 빛기둥을 끄고 어둡게 (남은 사람을 위해 상자는 그대로).

const SIZE = 1.1;

let shared = null;
let iconTex = null;
const iconTexture = () => {
  if (!iconTex) {
    iconTex = new THREE.CanvasTexture(crateIcon());
    iconTex.colorSpace = THREE.SRGBColorSpace;
  }
  return iconTex;
};
function parts() {
  if (shared) return shared;
  const wood = canvasTex(128, (g, S) => {
    g.fillStyle = '#8a5a2e';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#7c4f27' : '#946336';
      g.fillRect(0, (i * S) / 4 + 2, S, S / 4 - 4);
      g.fillStyle = 'rgba(40,22,10,0.55)';
      g.fillRect(0, (i * S) / 4, S, 3);
    }
    g.strokeStyle = '#3b2412';
    g.lineWidth = 10;
    g.strokeRect(5, 5, S - 10, S - 10);
    g.beginPath(); // 대각 보강목
    g.moveTo(10, S - 10);
    g.lineTo(S - 10, 10);
    g.stroke();
    // 빨간 잉크 느낌표 표시
    g.fillStyle = '#d8283f';
    g.beginPath();
    g.arc(S / 2, S / 2, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff3e0';
    g.fillRect(S / 2 - 5, S / 2 - 17, 10, 22);
    g.fillRect(S / 2 - 5, S / 2 + 9, 10, 8);
  });
  // 빛기둥 그림 (2026-12-02 사용자: 하늘 끝까지 + 뿌옇게 번진 빛, 딱딱한 원기둥 X): 가로는 가운데가 밝고 양옆으로 부드럽게 사라지고,
  // 세로는 바닥이 가장 밝고 위로 갈수록 천천히 옅어진다. 흰색 — 색은 재질 color 로
  const beamTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d');
    const img = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++) {
      const v = y / 255; // 0 = 위, 1 = 바닥
      const fadeY = Math.pow(v, 1.6) * 0.85 + 0.15 * Math.min(1, v * 4);
      for (let x = 0; x < 64; x++) {
        const u = (x - 31.5) / 32;
        const a = Math.exp(-u * u * 5) * fadeY;
        const i = (y * 64 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  shared = {
    box: new THREE.BoxGeometry(SIZE, SIZE, SIZE),
    woodMat: new THREE.MeshLambertMaterial({ map: wood, emissive: 0x2a1406, emissiveIntensity: 0.6 }),
    beamGeo: new THREE.PlaneGeometry(1, BEAM_H).translate(0, BEAM_H / 2, 0), // 카메라를 보는 세로 판 (폭은 scale.x 로)
    beamTex,
  };
  return shared;
}

export class SupplyCrates {
  constructor({ scene, session, sfx }) {
    this.scene = scene;
    this.session = session;
    this.sfx = sfx;
    this.items = new Map(); // id → { group, crate, beam, ring, born }
  }

  sync(time) {
    const S = this.session;
    for (const [id, c] of S.crates) {
      if (!this.items.has(id)) this.items.set(id, this.make(c, time));
    }
    for (const [id, it] of this.items) {
      if (S.crates.has(id)) continue;
      this.scene.remove(it.group);
      it.beam.children.forEach((m) => m.material.dispose());
      it.ring.material.dispose();
      this.items.delete(id);
    }
  }

  make(c, time) {
    const p = parts();
    const group = new THREE.Group();
    group.position.set(c.x, 0, c.z);
    const box = new THREE.Mesh(p.box, p.woodMat);
    box.position.y = SIZE / 2;
    const kind = MODEL[c.kind] ? c.kind : 'supply';
    const crate = placeModel(MODEL[kind], { fallback: box }); // 발이 y=0
    const color = BEAM_COLOR[kind];
    // 빛기둥 = 가운데 진한 줄기(core) + 넓고 옅은 번짐(haze) 두 겹, 늘 카메라 쪽을 본다(세로축만) — 하늘 끝까지 (BEAM_H)
    const beamMat = (op) => new THREE.MeshBasicMaterial({ map: p.beamTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const beam = new THREE.Group();
    for (const [w, op] of BEAM_LAYERS) {
      const m = new THREE.Mesh(p.beamGeo, beamMat(op));
      m.scale.x = w;
      m.userData.baseOpacity = op;
      m.userData.noCast = true;
      m.onBeforeRender = (_r, _s, cam) => {
        m.getWorldPosition(_wp);
        m.rotation.y = Math.atan2(cam.position.x - _wp.x, cam.position.z - _wp.z);
      };
      beam.add(m);
    }
    beam.userData.noInk = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    // 술래 탑뷰용 큰 상자 표시: 천장(7m) 위에 띄워서 플레이어 1인칭에서는 천장에 가려 안 보인다
    const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(), transparent: true })); // 깊이 검사 켬: 플레이어는 천장에 가려짐
    marker.scale.set(3.2, 3.2, 1);
    marker.position.y = WALL_H + 2.2;
    marker.renderOrder = 30;
    group.add(crate, beam, ring, marker);
    this.scene.add(group);
    return { group, crate, beam, ring, marker, born: time, landed: false };
  }

  update(time) {
    this.sync(time);
    const me = this.session.me;
    for (const [id, it] of this.items) {
      const c = this.session.crates.get(id);
      const k = Math.min(1, (time - it.born) / 0.7); // 떨어지기 0.7초
      const fall = 1 - k * k;
      it.crate.position.y = fall * 6 + (k >= 1 ? Math.abs(Math.sin((time - it.born - 0.7) * 6)) * 0.15 * Math.max(0, 1 - (time - it.born - 0.7) * 2) : 0);
      it.crate.rotation.y = Math.sin(time * 0.6 + id) * 0.25;
      if (k >= 1 && !it.landed) {
        it.landed = true;
        this.sfx?.play?.('crate');
      }
      const mine = c?.opened.has(me);
      it.beam.visible = !mine;
      it.ring.visible = !mine;
      it.crate.scale.setScalar(mine ? 0.85 : 1);
      const pulse = 0.85 + Math.sin(time * 3 + id) * 0.15;
      for (const m of it.beam.children) m.material.opacity = m.userData.baseOpacity * pulse;
      it.ring.scale.setScalar(1 + ((time * 0.8 + id) % 1) * 0.6);
      it.ring.material.opacity = 0.7 * (1 - ((time * 0.8 + id) % 1));
      it.marker.position.y = WALL_H + 2.2 + Math.sin(time * 2.4 + id) * 0.35;
    }
  }

  dispose() {
    for (const it of this.items.values()) this.scene.remove(it.group);
    this.items.clear();
  }
}

// 보급 상자 그림 (위에서 본 나무 상자 + 빨간 잉크 느낌표) — 술래 2D 지도·3D 탑뷰 표시. 한 번만 그린다.
let _crate = null;
export function crateIcon() {
  if (_crate) return _crate;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(12, 14, 78, 78);
  g.fillStyle = '#8a5a2e';
  g.fillRect(8, 8, 78, 78);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#7c4f27' : '#9a6838';
    g.fillRect(8, 8 + i * 19.5 + 1, 78, 17.5);
  }
  g.strokeStyle = '#2e1b0c';
  g.lineWidth = 7;
  g.strokeRect(11, 11, 72, 72);
  g.beginPath();
  g.moveTo(14, 80);
  g.lineTo(80, 14);
  g.stroke();
  g.fillStyle = '#d8283f';
  g.beginPath();
  g.arc(47, 47, 19, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#1a0a0e';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#fff3e0';
  g.fillRect(43, 34, 8, 16);
  g.fillRect(43, 54, 8, 6);
  _crate = c;
  return _crate;
}
