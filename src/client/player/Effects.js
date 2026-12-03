import * as THREE from 'three';
import { placeModel } from '../render/MapModels.js';
import { getModelLibrary } from '../render/AnimalModels.js';
import { GUN_FEEL } from '../../config/gunfeel.js';
import { texture } from '../render/Images.js';

// 일회성 연출: 총알 궤적, 지우개 수류탄, 폭발, 소환 연기.
// 사용자 이펙트 이미지(vfx.*)가 있으면 스프라이트로, 없으면 기본 도형으로.

// 검은 배경 이펙트 이미지는 가산 합성(검정 = 안 보임)으로 그린다.
export function vfxSprite(key, size, { additive = true } = {}) {
  const tex = texture(key);
  if (!tex) return null;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  const a = tex.image.width / tex.image.height;
  s.scale.set(size * Math.min(1, a), size / Math.max(1, a), 1);
  s.userData.base = s.scale.clone();
  return s;
}

// 총알 궤적: 가운데 밝은 심 + 바깥 빛 (Line 은 굵기를 못 바꿔서 원기둥 두 겹)
const TRACER_GEO = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// 펑 이펙트용 작은 그림 (처음 쓸 때 한 번): 노란 낙서 별 · 종이 조각 3종(공책 줄·흰 종이·모눈)
let starTex = null;
function doodleStar() {
  if (starTex) return starTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 12 : 28, a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.closePath();
  g.fillStyle = '#ffd84a';
  g.fill();
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.strokeStyle = '#2b2433';
  g.stroke();
  starTex = new THREE.CanvasTexture(c);
  starTex.colorSpace = THREE.SRGBColorSpace;
  return starTex;
}
// 부드러운 연기 한 덩이 (가운데 진하고 가장자리로 사라지는 몽글몽글 원 3개)
let puffTexture = null;
function puffTex() {
  if (puffTexture) return puffTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (const [x, y, r] of [[64, 64, 52], [44, 56, 34], [84, 70, 32]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  puffTexture = new THREE.CanvasTexture(c);
  return puffTexture;
}
const scrapTex = [];
// 잉크 방울: 가운데가 진하고 가장자리가 살짝 번진 동그라미 (색은 재질 color 로)
let _inkDot = null;
function inkDot() {
  if (_inkDot) return _inkDot;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 2, 16, 16, 15);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.7, 'rgba(255,255,255,0.95)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(16, 16, 15, 0, Math.PI * 2);
  g.fill();
  _inkDot = new THREE.CanvasTexture(c);
  _inkDot.colorSpace = THREE.SRGBColorSpace;
  return _inkDot;
}

function paperScrap(kind) {
  if (scrapTex[kind]) return scrapTex[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = kind === 0 ? 'rgba(80,120,190,0.7)' : 'rgba(120,140,170,0.35)';
  g.lineWidth = 2;
  if (kind === 0) for (let y = 10; y < 64; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } // 공책 줄
  if (kind === 2) for (let p = 8; p < 64; p += 12) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 64); g.moveTo(0, p); g.lineTo(64, p); g.stroke(); } // 모눈
  g.strokeStyle = 'rgba(40,30,40,0.5)';
  g.lineWidth = 3;
  g.strokeRect(1, 1, 62, 62);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (scrapTex[kind] = t);
}

// 총알 자국 그림 (처음 쓸 때 한 번 그림): 까만 구멍 + 그을음 + 금
let holeTex = null;
const SNAP_M = 0.35; // 기둥 자국을 모델 겉면으로 옮길 때 찾는 앞뒤 거리 (판정 원기둥과 모델 차이보다 크게)
const _snapO = new THREE.Vector3(), _snapM = new THREE.Matrix4();
const isShown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
let puddleTex = null;
function bulletHoleTexture() {
  if (holeTex) return holeTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const soot = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  soot.addColorStop(0, 'rgba(12,10,14,0.85)');
  soot.addColorStop(0.45, 'rgba(20,16,22,0.45)');
  soot.addColorStop(1, 'rgba(20,16,22,0)');
  g.fillStyle = soot;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(8,6,10,0.9)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + i * 0.7;
    g.beginPath();
    g.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6);
    g.lineTo(32 + Math.cos(a + 0.25) * 15, 32 + Math.sin(a + 0.25) * 15);
    g.lineTo(32 + Math.cos(a - 0.1) * (20 + (i % 3) * 3), 32 + Math.sin(a - 0.1) * (20 + (i % 3) * 3));
    g.stroke();
  }
  g.fillStyle = 'rgba(240,228,204,0.8)'; // 깨진 돌가루 테두리 (밝게 → 어두운 벽에서도 보임)
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = 13 + (i % 2 ? 2.5 : -1);
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.fill();
  g.fillStyle = '#050407';
  g.beginPath();
  g.arc(32, 32, 10, 0, Math.PI * 2);
  g.fill();
  holeTex = new THREE.CanvasTexture(c);
  holeTex.colorSpace = THREE.SRGBColorSpace;
  return holeTex;
}
const HOLE_GEO = new THREE.PlaneGeometry(1, 1);

export class Effects {
  /** @param opts.holeSec 총알 자국이 남는 시간, opts.holeMax 동시에 남는 최대 개수 (balance.gun) */
  constructor(scene, { holeSec = 5, holeMax = 60 } = {}) {
    this.scene = scene;
    this.items = [];
    this.holeSec = holeSec;
    this.holeMax = holeMax;
    this.holes = 0;
  }

  /**
   * 총알 궤적. follow 가 있으면 사라질 때까지 매 프레임 시작점을 다시 받는다
   * (내 총: 화면을 빨리 돌려도 선이 항상 지금 총구에서 나가게).
   */
  tracer(a, b, color = 0xffd27a, follow = null) {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    // 내 총(follow): 카메라에서 멀수록 굵게 → 화면에서는 처음부터 끝까지 같은 굵기 (총구 앞이 뭉툭하게 커지지 않음)
    // 남의 총: 일정한 굵기 (멀리서 보므로)
    let geo = TRACER_GEO;
    if (follow) {
      const near = 0.55, far = near + a.distanceTo(b);
      geo = new THREE.CylinderGeometry(far, near, 1, 6, 1, true); // 위(+Y)=끝점, 아래=총구
    }
    const core = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff4d0, opacity: 1, ...add }));
    const glow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, opacity: 0.45, ...add }));
    const [rc, rg] = follow ? [0.0055, 0.016] : [0.03, 0.08];
    core.scale.set(rc, 1, rc);
    glow.scale.set(rg, 1, rg);
    const g = new THREE.Group();
    g.add(glow, core);
    g.renderOrder = 5;
    const it = { obj: g, life: 0.09, max: 0.09, kind: 'tracer', a: a.clone(), b: b.clone(), follow, mats: [core.material, glow.material], geo: geo === TRACER_GEO ? null : geo };
    this.placeTracer(it);
    this.scene.add(g);
    this.items.push(it);
  }

  placeTracer(it) {
    if (it.follow) it.a.copy(it.follow());
    const d = new THREE.Vector3().subVectors(it.b, it.a);
    const len = d.length();
    if (len < 1e-4) return;
    it.obj.position.copy(it.a).addScaledVector(d, 0.5);
    it.obj.quaternion.setFromUnitVectors(Y_AXIS, d.multiplyScalar(1 / len));
    it.obj.scale.set(1, len, 1);
  }

  // 끈적 잉크 웅덩이 (바닥, sec 초 뒤 사라짐)
  puddle(x, z, r, sec) {
    if (!puddleTex) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(52,16,70,0.85)';
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2, rr = 50 + Math.sin(i * 2.7) * 8 + Math.cos(i * 1.3) * 5;
        g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr);
      }
      g.fill();
      g.fillStyle = 'rgba(160,90,220,0.35)';
      g.beginPath();
      g.ellipse(52, 50, 18, 9, -0.5, 0, Math.PI * 2);
      g.fill();
      puddleTex = new THREE.CanvasTexture(c);
      puddleTex.colorSpace = THREE.SRGBColorSpace;
    }
    const mat = new THREE.MeshBasicMaterial({ map: puddleTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const m = new THREE.Mesh(HOLE_GEO, mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.setScalar(r * 2);
    m.position.set(x, 0.03, z);
    this.scene.add(m);
    this.items.push({ obj: m, life: sec, max: sec, kind: 'hole', mats: [mat] });
    this.holes++;
  }

  // 총알이 멈춘 점 앞뒤 SNAP_M 안에서 장면의 shotSurface 모델(기둥 — SceneBuilder)에 닿는 겉면과 그 면 방향.
  //  null = 모델에 안 닿음, undefined = 붙일 모델이 없음(그대로 쓴다)
  snapToSurface(point, dir) {
    const targets = this.scene.children.filter((o) => o.userData.shotSurface && o.visible);
    if (!targets.length) return undefined;
    const rc = (this._rc ||= new THREE.Raycaster());
    rc.set(_snapO.copy(point).addScaledVector(dir, -SNAP_M), dir);
    rc.far = SNAP_M * 2;
    const hit = rc.intersectObjects(targets, true).find((h) => h.face && isShown(h.object));
    if (!hit) return null;
    const n = hit.face.normal.clone();
    if (hit.instanceId != null) {
      hit.object.getMatrixAt(hit.instanceId, _snapM);
      n.transformDirection(_snapM);
    }
    n.transformDirection(hit.object.matrixWorld);
    if (n.dot(dir) > 0) n.negate();
    return { point: hit.point, normal: n };
  }

  // 벽·기둥·바닥·천장에 총알 자국 (holeSec 동안, 마지막 1초에 흐려짐)
  //  dir(총알 방향, 단위): 기둥은 판정 모양(원기둥)과 그려진 모델(팔각·장식)이 조금 달라서 모델 겉면으로 옮겨 붙인다.
  //  모델에 안 닿으면(판정만 스친 곳) 자국 없음 — 예전엔 기둥 옆 공중에 떠 있었다 (2026-12-03 사용자 사진)
  bulletHole(point, normal, kind, dir = null) {
    if (kind === 'pillar' && dir) {
      const s = this.snapToSurface(point, dir);
      if (s === null) return;
      if (s) ({ point, normal } = s);
    }
    if (this.holes >= this.holeMax) {
      const old = this.items.find((x) => x.kind === 'hole');
      if (old) old.life = Math.min(old.life, 0.001);
    }
    const mat = new THREE.MeshBasicMaterial({ map: bulletHoleTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = new THREE.Mesh(HOLE_GEO, mat);
    m.scale.setScalar(0.3 + Math.random() * 0.08);
    m.quaternion.setFromUnitVectors(Z_AXIS, normal);
    m.rotateZ(Math.random() * Math.PI * 2);
    m.position.copy(point).addScaledVector(normal, 0.012);
    this.scene.add(m);
    this.holes++;
    this.items.push({ obj: m, life: this.holeSec, max: this.holeSec, kind: 'hole', mats: [mat] });
  }

  // 총구에서 번쩍이는 불꽃 (별 모양 스프라이트 + 빛무리) — 사용자 IMG_1240 분위기
  muzzle(p, size = 0.6) {
    const sp = vfxSprite('vfx.muzzle', size);
    if (sp) {
      sp.position.copy(p);
      sp.material.rotation = Math.random() * Math.PI * 2;
      sp.renderOrder = 6;
      this.scene.add(sp);
      this.items.push({ obj: sp, life: 0.06, max: 0.06, kind: 'burst', from: 0.75, to: 1.35 });
    }
    const glow = vfxSprite('vfx.spark', size * 0.8);
    if (glow) {
      glow.position.copy(p);
      glow.renderOrder = 5;
      this.scene.add(glow);
      this.items.push({ obj: glow, life: 0.08, max: 0.08, kind: 'burst', from: 0.9, to: 1.8 });
    }
  }

  spark(p, color = 0xffffff) {
    const sp = vfxSprite('vfx.spark', 0.5);
    if (sp) {
      sp.position.copy(p);
      sp.material.rotation = Math.random() * Math.PI * 2;
      this.scene.add(sp);
      this.items.push({ obj: sp, life: 0.12, max: 0.12, kind: 'burst', from: 0.6, to: 1.4 });
      return;
    }
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.copy(p);
    this.scene.add(m);
    this.items.push({ obj: m, life: 0.12, max: 0.12, kind: 'grow' });
  }

  grenade(sx, sz, x, z, fuse) {
    // 3D 지우개 수류탄 (못 받으면 2D 그림 → 그것도 없으면 상자)
    const sp = vfxSprite('vfx.grenade', 0.55, { additive: false });
    const g = placeModel('grenade_eraser', { fallback: sp });
    if (getModelLibrary()?.defs.grenade_eraser) {
      this.scene.add(g);
      this.items.push({ obj: g, life: fuse, max: fuse, kind: 'arc', sx, sz, x, z });
      return;
    }
    if (sp) {
      this.scene.add(sp);
      this.items.push({ obj: sp, life: fuse, max: fuse, kind: 'arc', sx, sz, x, z, spin: true });
      return;
    }
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.18, 0.2),
      [0xf06a8a, 0xf06a8a, 0xffffff, 0xffffff, 0x3a7bd5, 0x3a7bd5].reduce((arr, c) => (arr.push(new THREE.MeshLambertMaterial({ color: c })), arr), []),
    );
    this.scene.add(m);
    this.items.push({ obj: m, life: fuse, max: fuse, kind: 'arc', sx, sz, x, z });
  }

  boom(x, z, r) {
    const burst = vfxSprite('vfx.eraser_boom', r * 1.6);
    if (burst) {
      burst.position.set(x, 1.2, z);
      this.scene.add(burst);
      this.items.push({ obj: burst, life: 0.55, max: 0.55, kind: 'burst', from: 0.5, to: 1.5 });
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.2, r * 0.3, 48),
      new THREE.MeshBasicMaterial({ color: 0xfff6e8, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.3, z);
    this.scene.add(ring);
    this.items.push({ obj: ring, life: 0.5, max: 0.5, kind: 'ring', r });
    for (let i = 0; i < 26; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.15), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf06a8a : 0xffffff, transparent: true }));
      c.position.set(x, 0.5, z);
      const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 6;
      this.scene.add(c);
      this.items.push({ obj: c, life: 0.8, max: 0.8, kind: 'debris', vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 3 + Math.random() * 4 });
    }
  }

  puff(x, z, big) {
    for (let i = 0; i < (big ? 30 : 14); i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.15, 6, 6), new THREE.MeshBasicMaterial({ color: 0xefe7d6, transparent: true }));
      c.position.set(x + (Math.random() - 0.5), 0.3, z + (Math.random() - 0.5));
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * (big ? 5 : 2.5);
      this.scene.add(c);
      this.items.push({ obj: c, life: 0.7, max: 0.7, kind: 'debris', vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 3, g: 2 });
    }
  }

  // 캐릭터가 쓰러질 때 '펑' (2026-12-01 사용자): 몸 높이 전체를 감싸는 잉크·종이 연기 + 아주 작은 지우개 폭탄·보스 연필 모델이
  // 사방으로 튀고 + 노란 낙서 별. h = 캐릭터 키(m). 연기는 커지며 옅어지고, 장난감 조각은 빙글 돌며 떨어지다 작아져 사라진다.
  poof(x, z, h = 1.7) {
    for (let i = 0; i < 14; i++) {
      const dark = i % 3 === 0;
      const s0 = 0.35 + Math.random() * 0.3;
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: dark ? 0x3a3044 : 0xf4ecdc, transparent: true, opacity: 0.8, depthWrite: false }));
      c.material.rotation = Math.random() * Math.PI * 2;
      c.scale.setScalar(s0);
      const a = Math.random() * Math.PI * 2, r = 0.25 + Math.random() * 0.35;
      c.position.set(x + Math.cos(a) * r, 0.15 + Math.random() * h, z + Math.sin(a) * r);
      this.scene.add(c);
      this.items.push({ obj: c, life: 0.7 + Math.random() * 0.25, max: 0.9, kind: 'cloud', s0, vx: Math.cos(a) * 0.9, vz: Math.sin(a) * 0.9 });
    }
    const toys = [['grenade_eraser', 0.38], ['boss_pencil', 0.12], ['boss_inkbomb', 0.18]];
    for (let i = 0; i < 9; i++) {
      const [name, k] = toys[i % toys.length];
      const g = new THREE.Group();
      g.add(placeModel(name, { fallback: new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.25), new THREE.MeshLambertMaterial({ color: 0xf06a8a })) }));
      g.scale.setScalar(k);
      g.position.set(x, h * (0.35 + Math.random() * 0.4), z);
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 3;
      this.scene.add(g);
      this.items.push({ obj: g, life: 0.9, max: 0.9, kind: 'toy', k, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 3 + Math.random() * 3, spin: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14) });
    }
    // 종이 조각 (사용자: 장난감 조각과 함께 섞어서) — 공책 종이·흰 종이가 팔랑팔랑 천천히 떨어진다
    for (let i = 0; i < 14; i++) {
      const w = 0.1 + Math.random() * 0.1;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (0.7 + Math.random() * 0.6)), new THREE.MeshBasicMaterial({ map: paperScrap(i % 3), color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.position.set(x + (Math.random() - 0.5) * 0.4, h * (0.3 + Math.random() * 0.6), z + (Math.random() - 0.5) * 0.4);
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 2.5;
      this.scene.add(m);
      this.items.push({ obj: m, life: 1.3 + Math.random() * 0.4, max: 1.6, kind: 'paper', vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1.5 + Math.random() * 2.5, spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), seed: Math.random() * 6 });
    }
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: doodleStar(), transparent: true, depthWrite: false }));
      sp.scale.setScalar(0.32);
      sp.position.set(x, h * 0.9, z);
      const a = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      this.scene.add(sp);
      this.items.push({ obj: sp, life: 0.85, max: 0.85, kind: 'debris', vx: Math.cos(a) * 1.8, vz: Math.sin(a) * 1.8, vy: 2.5 + Math.random(), g: 4 });
    }
  }

  // 보스·초대형 맞을 때 그림 스티커 펑 (2026-12-02 사용자 그림 vfx.boss_hit_1~3) — 그림을 못 받았으면 아무것도 안 함
  bossHit(p, width) {
    const H = GUN_FEEL.monsterHit;
    const size = Math.max(H.bossMin, Math.min(H.bossMax, width * H.bossSize));
    const sp = vfxSprite('vfx.boss_hit_' + (1 + Math.floor(Math.random() * 3)), size, { additive: false });
    if (!sp) return;
    sp.position.copy(p);
    sp.material.rotation = (Math.random() - 0.5) * 0.8;
    sp.renderOrder = 6;
    this.scene.add(sp);
    this.items.push({ obj: sp, life: H.bossSec, max: H.bossSec, kind: 'burst', from: H.bossGrow[0], to: H.bossGrow[1] });
  }

  // 몬스터 피격 튐 (2026-12-02 사용자): 맞은 자리 p 에서 총알 방향 dir 쪽으로 종이 조각 + 그 몬스터 그림 색 잉크 방울
  hitBurst(p, dir, inkHex) {
    const H = GUN_FEEL.monsterHit;
    const rnd = ([a, b]) => a + Math.random() * (b - a);
    const d = dir.clone().setY(0).normalize();
    const fling = () => {
      const a = Math.atan2(d.z, d.x) + (Math.random() - 0.5) * Math.PI * H.spread;
      const s = rnd(H.speed);
      return { vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1 + Math.random() * 2.2 };
    };
    for (let i = 0; i < H.ink; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: inkDot(), color: inkHex, transparent: true, depthWrite: false }));
      sp.scale.setScalar(rnd(H.inkSize));
      sp.position.copy(p);
      this.scene.add(sp);
      this.items.push({ obj: sp, life: H.life * (0.7 + Math.random() * 0.4), max: H.life, kind: 'debris', g: 9, ...fling() });
    }
    for (let i = 0; i < H.paper; i++) {
      const w = rnd(H.paperSize);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (0.7 + Math.random() * 0.6)), new THREE.MeshBasicMaterial({ map: paperScrap(i % 3), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.position.copy(p);
      this.scene.add(m);
      const f = fling();
      this.items.push({ obj: m, life: H.life * 1.6, max: H.life * 1.6, kind: 'paper', vx: f.vx * 0.6, vz: f.vz * 0.6, vy: f.vy, spin: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), seed: Math.random() * 6 });
    }
  }

  update(dt) {
    const keep = [];
    for (const it of this.items) {
      it.life -= dt;
      const k = 1 - it.life / it.max;
      const o = it.obj;
      if (it.life <= 0) {
        this.scene.remove(o);
        if (it.mats) {
          it.mats.forEach((m) => m.dispose()); // 공유 도형(궤적·자국)은 지우지 않음
          it.geo?.dispose();
        } else if (it.kind !== 'toy') {
          o.geometry?.dispose(); // 장난감 조각은 모델 라이브러리의 공유 도형이라 지우지 않음
          if (it.kind === 'cloud' || it.kind === 'paper' || o.isSprite) o.material?.dispose(); // 그림(map)은 공유라 그대로
        }
        if (it.kind === 'hole') this.holes--;
        continue;
      }
      if (it.kind === 'fade') o.material.opacity = 1 - k;
      else if (it.kind === 'tracer') {
        this.placeTracer(it);
        it.mats[0].opacity = 1 - k * k;
        it.mats[1].opacity = 0.45 * (1 - k);
      } else if (it.kind === 'hole') o.material.opacity = Math.min(1, it.life);
      else if (it.kind === 'grow') {
        o.scale.setScalar(1 + k * 3);
        o.material.opacity = 1 - k;
      } else if (it.kind === 'burst') {
        const sc = it.from + (it.to - it.from) * k;
        o.scale.set(o.userData.base.x * sc, o.userData.base.y * sc, 1);
        o.material.opacity = 1 - k * k;
      } else if (it.kind === 'arc') {
        o.position.set(it.sx + (it.x - it.sx) * k, 1.4 + Math.sin(k * Math.PI) * 3 - k * 1.2, it.sz + (it.z - it.sz) * k);
        if (it.spin) o.material.rotation += dt * 10;
        else o.rotation.x += dt * 12;
      } else if (it.kind === 'ring') {
        o.scale.setScalar(1 + k * 3.2);
        o.material.opacity = 1 - k;
      } else if (it.kind === 'cloud') {
        o.scale.setScalar(it.s0 * (1 + k * 2.2));
        o.position.x += it.vx * dt;
        o.position.z += it.vz * dt;
        o.position.y += dt * 0.5;
        o.material.opacity = 0.8 * (1 - k) * (1 - k);
      } else if (it.kind === 'paper') {
        // 공기 저항: 수평 속도는 줄고, 떨어지는 속도는 작게 제한 + 좌우로 살랑
        it.vx *= 1 - 2.2 * dt;
        it.vz *= 1 - 2.2 * dt;
        it.vy = Math.max(-0.9, it.vy - 6 * dt);
        o.position.x += (it.vx + Math.sin((it.seed + k * 9) * 2) * 0.6) * dt;
        o.position.y = Math.max(0.02, o.position.y + it.vy * dt);
        o.position.z += it.vz * dt;
        o.rotation.x += it.spin.x * dt;
        o.rotation.y += it.spin.y * dt;
        o.rotation.z += it.spin.z * dt;
        o.material.opacity = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      } else if (it.kind === 'toy') {
        it.vy -= 12 * dt;
        o.position.x += it.vx * dt;
        o.position.y = Math.max(0.05, o.position.y + it.vy * dt);
        o.position.z += it.vz * dt;
        o.rotation.x += it.spin.x * dt;
        o.rotation.y += it.spin.y * dt;
        o.rotation.z += it.spin.z * dt;
        o.scale.setScalar(it.k * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1)); // 끝에 작아지며 사라짐
      } else if (it.kind === 'debris') {
        it.vy -= (it.g ?? 12) * dt;
        o.position.x += it.vx * dt;
        o.position.y = Math.max(0.05, o.position.y + it.vy * dt);
        o.position.z += it.vz * dt;
        o.material.opacity = 1 - k;
      }
      keep.push(it);
    }
    this.items = keep;
  }
}
