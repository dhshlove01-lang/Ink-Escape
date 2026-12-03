import * as THREE from 'three';
import { GLTFLoader } from '../../../vendor/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from '../../../vendor/addons/utils/SkeletonUtils.js';
import { PROCEDURAL_MODELS } from './models/index.js';
import { tintedHatImage } from './HatTint.js';

// GLB 모델 불러오기·보정·복제. 못 불러오면 null 을 주고, 쓰는 쪽은 임시 모델로 대체한다.
// 2026-11-30 사용자: 모델이 오기 전에 옛 임시 도형이 잠깐씩 보였다 → 쓰는 쪽은 받는 동안 아무것도 안 보이고,
// 임시 모델은 진짜로 못 받았을 때만(onFail) 보여 준다.
// procedural(코드 모델)은 복제하지 않고 쓸 때마다 새로 만든다 (뼈대가 있는 SkinnedMesh 는 clone 하면 깨진다).
// 리깅된 GLB(Tripo 캐릭터)는 SkeletonUtils.clone 으로 복제하고, 애니메이션 클립도 같이 넘긴다.
// 불러오기가 늦게 끝나면 onReady 로 바꿔 끼울 수 있다.

export class ModelLibrary {
  constructor(defs) {
    this.defs = defs;
    this.models = new Map();
    this.waiters = new Map();
    this.factories = new Map(); // 코드 모델: 이름 → 보정까지 한 새 모델을 돌려주는 함수
    this.pending = new Map(); // 불러오는 중인 약속 (같은 모델을 두 번 받지 않는다)
    this.failed = new Set(); // 못 받은 모델 이름
    this.failWaiters = new Map();
    this.loader = new GLTFLoader();
  }

  // lazy: true 인 모델은 시작할 때 받지 않는다 (필요할 때 load(name) 으로)
  loadAll() {
    return Promise.allSettled(Object.keys(this.defs).filter((n) => !this.defs[n].lazy).map((name) => this.load(name)));
  }

  load(name) {
    if (this.pending.has(name)) return this.pending.get(name);
    const p = this._load(name).finally(() => this.pending.delete(name));
    this.pending.set(name, p);
    return p;
  }

  async _load(name) {
    const def = this.defs[name];
    try {
      if (def.base) {
        // 다른 모델을 그대로 쓰고 모자·목도리 색만 바꾼다 (토끼 4색) — 원본은 한 번만 받는다
        await this.load(def.base);
        const m = this.get(def.base);
        if (!m) throw new Error('base model missing: ' + def.base);
        if (def.tint != null) tintModel(m, def.tint);
        const bm = this.defs[def.base].material;
        if (bm?.maxLight || bm?.mapBias) capLight(m, bm); // 색 바꾸며 복사한 재질에도 다시 (onBeforeCompile 은 복사되지 않는다)
        this.models.set(name, m);
      } else if (def.procedural) {
        const make = await PROCEDURAL_MODELS[def.procedural]();
        const build = () => this.normalize(make(), def);
        build(); // 한 번 만들어 보아 오류를 여기서 잡는다
        this.factories.set(name, build);
        this.models.set(name, true);
      } else {
        const gltf = await this.loader.loadAsync(def.url);
        const outer = this.normalize(gltf.scene, def);
        // 달리기 클립에는 앞으로 나아가는 뿌리 이동(root motion)이 들어 있다 → 그대로 두면
        // 모델이 제자리에서 앞으로 흘러가 몸통(충돌 위치)과 어긋난다. Hips 의 앞뒤·좌우 이동만 지운다.
        for (const clip of gltf.animations || []) stripRootMotion(clip);
        // 애니메이션 클립(run·walk 등)은 복제본마다 AnimationMixer 로 재생한다 → 모델과 함께 보관
        outer.userData.animations = gltf.animations || [];
        this.models.set(name, outer);
      }
      for (const fn of this.waiters.get(name) || []) fn();
      this.waiters.delete(name);
    } catch (e) {
      console.warn(`[model] ${name} 불러오기 실패 — 임시 모델 사용`, e);
      this.waiters.delete(name); // 바꿔 끼울 함수(와 그 화면)를 붙잡아 두지 않는다 (2026-11-30)
      this.failed.add(name);
      for (const fn of this.failWaiters.get(name) || []) fn();
      this.failWaiters.delete(name);
    }
  }

  // 앞이 -Z, 가장 긴 변 = size, anchor 'bottom' 이면 발이 y=0
  normalize(scene, def) {
    scene.rotation.y = def.rotateY || 0;
    scene.rotation.x = def.rotateX || 0; // 세워져 나온 모델 눕히기 (예: 팔레트, 2026-12-03)
    hideClearParts(scene);
    const holder = new THREE.Group();
    holder.add(scene);
    holder.updateMatrixWorld(true);
    const box = visibleBox(holder); // 안 보이는 부품(코드 모델의 root 상자 등)은 크기 계산에서 뺀다
    const dim = box.getSize(new THREE.Vector3());
    const k = (def.size || 1) / Math.max(dim.x, dim.y, dim.z);
    const center = box.getCenter(new THREE.Vector3());
    scene.position.x -= center.x;
    scene.position.z -= center.z;
    scene.position.y = def.anchor === 'bottom' ? -box.min.y : -center.y;
    holder.scale.setScalar(k);
    if (def.material) scene.traverse((o) => {
      if (!o.isMesh) return;
      const m = def.material;
      if (m.metalness !== undefined) o.material.metalness = m.metalness;
      if (m.roughness !== undefined) o.material.roughness = m.roughness;
      if (m.darkenNeutral && o.material.map) o.material.map = darkenNeutral(o.material.map, m.darkenNeutral);
      if (m.brighten) o.material.color.multiplyScalar(m.brighten); // 텍스처가 원래 어두운 모델 (models.js material.brighten)
    });
    if (def.material?.maxLight || def.material?.mapBias) capLight(scene, def.material);
    // 텍스처 선명도: 비등방성 필터(비스듬한 면·원거리) + 삼선형 밉맵
    scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.map) { m.map.anisotropy = 8; m.map.minFilter = THREE.LinearMipmapLinearFilter; }
      }
    });
    const outer = new THREE.Group();
    outer.add(holder);
    if (def.tip === '-z') {
      outer.userData.tip = findFrontTip(outer);
      outer.userData.grip = findGrip(outer); // 총 손잡이 자리 (1인칭 앞발이 쥐는 곳)
      outer.userData.gripTilt = findGripTilt(outer); // 손잡이가 뒤로 젖혀진 각도(도) — 오른발이 이 각도로 감싼다
      outer.userData.handguard = findHandguard(outer); // 앞몸통 아래면·옆면 (왼발이 받치는 자리)
      outer.userData.sight = findSightTop(outer); // 가늠쇠 꼭대기 = 1인칭 빨간 점이 놓이는 자리
    }
    return outer;
  }

  has(name) {
    return this.models.has(name);
  }

  get(name) {
    const f = this.factories.get(name);
    if (f) return f();
    const m = this.models.get(name);
    if (!m) return null;
    // 리깅(SkinnedMesh)은 clone(true) 하면 스킨·본 연결이 끊긴다 → SkeletonUtils
    const copy = hasSkin(m) ? cloneSkinned(m) : m.clone(true);
    copy.userData.animations = m.userData.animations || [];
    if (m.userData.tip) copy.userData.tip = m.userData.tip;
    if (m.userData.grip) copy.userData.grip = m.userData.grip;
    if (m.userData.gripTilt !== undefined) copy.userData.gripTilt = m.userData.gripTilt;
    if (m.userData.handguard) copy.userData.handguard = m.userData.handguard;
    if (m.userData.sight) copy.userData.sight = m.userData.sight;
    return copy;
  }

  onReady(name, fn) {
    if (this.models.has(name)) return fn();
    if (!this.waiters.has(name)) this.waiters.set(name, []);
    this.waiters.get(name).push(fn);
  }

  // 못 받았을 때 (이미 못 받았으면 바로). 정의가 없는 이름도 "못 받음"으로 본다
  onFail(name, fn) {
    if (!this.defs[name] || this.failed.has(name)) return fn();
    if (this.models.has(name)) return;
    if (!this.failWaiters.has(name)) this.failWaiters.set(name, []);
    this.failWaiters.get(name).push(fn);
  }
}

// 모델 텍스처의 모자·목도리 색만 hex 로 (재질·텍스처는 복제 — 원본 모델은 그대로)
// 캐릭터 재질 셰이더 손보기 (models.js CHARACTER.material)
//  maxLight (2026-12-02 사용자: 흰 토끼가 빛을 받아 하얗게 번쩍임): 조명 받은 색(선형)을 채널마다 이 값 이하로 →
//    블룸(PostRenderer threshold 0.85)이 번지지 않고 반짝이는 하이라이트도 없다.
//  mapBias (2026-12-02 사용자: 멀리서 모자·목도리가 깨져 보임): Tripo 텍스처는 조각(UV 섬)이 빽빽이 붙어 있어
//    멀리서 쓰는 작은 밉맵 단계에서 옆 조각의 흰 털이 모자에 섞여 흰 줄·점이 된다 → 밉맵을 이만큼(음수) 덜 내려가게.
// 같은 값끼리는 셰이더 프로그램을 같이 쓴다.
function capLight(root, { maxLight = 0, mapBias = 0 }) {
  const key = `char${maxLight}|${mapBias}`;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m._charKey === key) continue; // (userData 는 재질 복사 때 따라가지만 onBeforeCompile 은 안 따라가서 따로 표시)
      m._charKey = key;
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        if (mapBias) {
          sh.fragmentShader = sh.fragmentShader.replace(
            '#include <map_fragment>',
            THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${mapBias.toFixed(2)} )`),
          );
        }
        if (maxLight) {
          sh.fragmentShader = sh.fragmentShader.replace(
            '#include <opaque_fragment>',
            `#include <opaque_fragment>\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(${maxLight.toFixed(3)}));`,
          );
        }
      };
      m.customProgramCacheKey = () => key;
      m.needsUpdate = true;
    }
  });
}

function tintModel(root, hex) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
      if (!m.map?.image) return m;
      const c = m.clone();
      c.map = m.map.clone();
      // clone() 은 그림(source)을 같이 쓴다 → image 만 바꾸면 원본 토끼 그림까지 바뀌어 처음 칠한 빨강이 모두에게 번졌다
      //  (2026-12-03 사용자 "다 빨강으로 나와"). 새 source 로 따로 둔다.
      c.map.source = new THREE.Source(tintedHatImage(m.map.image, hex));
      c.map.needsUpdate = true;
      return c;
    });
    if (o.material.length === 1) o.material = o.material[0];
  });
}

// 채도가 낮은(회색) 픽셀만 어둡게. 보라·노랑·빨강처럼 색이 있는 부분은 유지.
function darkenNeutral(tex, factor) {
  const img = tex.image;
  if (!img || !img.width) return tex;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gg = p[i + 1], b = p[i + 2];
    const sat = Math.max(r, gg, b) - Math.min(r, gg, b);
    const t = Math.min(1, sat / 70); // 0 = 회색, 1 = 뚜렷한 색
    const k = factor + (1 - factor) * t;
    p[i] = r * k;
    p[i + 1] = gg * k;
    p[i + 2] = b * k;
  }
  g.putImageData(d, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.flipY = tex.flipY; // glTF 텍스처는 flipY=false
  out.colorSpace = tex.colorSpace;
  out.wrapS = tex.wrapS;
  out.wrapT = tex.wrapT;
  out.anisotropy = 4;
  return out;
}

// 가늠쇠(사이트) 꼭대기: 가장 높은 점들 → 1인칭 빨간 점을 이 자리에 놓는다
function findSightTop(root) {
  root.updateMatrixWorld(true);
  const pts = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 4000));
    for (let i = 0; i < pos.count; i += step) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  });
  if (!pts.length) return null;
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const top = pts.filter((p) => p.y > maxY - (maxY - minY) * 0.06);
  return {
    x: top.reduce((a, p) => a + p.x, 0) / top.length,
    y: maxY,
    z: top.reduce((a, p) => a + p.z, 0) / top.length,
  };
}

// 총 손잡이 자리: 아래쪽 25% 안에서 가장 뒤(+Z)쪽에 뭉친 점들 = 권총 손잡이 (탄창은 앞에 달려 있다).
// 1인칭 앞발이 이 자리를 쥐도록 총을 놓는다 (총 모델이 바뀌어도 자동으로 맞음).
function findGrip(root) {
  root.updateMatrixWorld(true);
  const pts = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 4000));
    for (let i = 0; i < pos.count; i += step) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  });
  if (!pts.length) return null;
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const low = pts.filter((p) => p.y < minY + (maxY - minY) * 0.25);
  const base = low.length ? low : pts;
  // 아래쪽 무리 안에서 가장 뒤쪽(+Z)에 붙은 점들 = 손잡이 (탄창은 그보다 앞에 매달려 있다)
  let rearZ = -Infinity;
  for (const p of base) rearZ = Math.max(rearZ, p.z);
  const rear = base.filter((p) => p.z > rearZ - 0.08);
  const sel = rear.length ? rear : base;
  const x = sel.reduce((a, p) => a + p.x, 0) / sel.length;
  const y = sel.reduce((a, p) => a + p.y, 0) / sel.length;
  const z = sel.reduce((a, p) => a + p.z, 0) / sel.length;
  return { x, y, z };
}

// 손잡이 축의 기울기(도): 아래로 갈수록 뒤(+Z)로 젖혀진 각도. 1인칭 오른발이 이 축에 맞춰 쥔다.
// 아래쪽을 y 밴드로 나눠 밴드마다 "뒤쪽(z>0)" 점들의 z 중앙값을 직선 z = a·y + b 로 맞춘다.
function findGripTilt(root) {
  const pts = samplePoints(root, 4000);
  if (pts.length < 100) return null;
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const Y0 = minY + (maxY - minY) * 0.45; // 손잡이 높이(아래쪽 절반)만 본다
  const NB = 10;
  const bands = [];
  for (let i = 0; i < NB; i++) {
    const y0 = Y0 + (minY - Y0) * (i / NB), y1 = Y0 + (minY - Y0) * ((i + 1) / NB);
    const sel = pts.filter((p) => p.y <= y0 && p.y > y1 && p.z > 0.0);
    if (sel.length < 12) continue;
    const zs = sel.map((p) => p.z).sort((a, b) => a - b);
    const z0 = zs[0], z1 = zs[zs.length - 1];
    // 단면 중심 = (최소+최대)/2 — 중앙값은 손잡이 뒤쪽 돌출에 끌려간다
    bands.push({ y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: z1 - z0, n: sel.length });
  }
  // 손잡이 단면(앞뒤 폭이 좁은 밴드)만 골라 최소제곱 직선 (점 수로 가중)
  const use = bands.filter((b) => b.w < 0.35 * (maxY - minY) + 0.02 && b.n >= 20);
  if (use.length < 2) return null;
  const wsum = use.reduce((a, b) => a + b.n, 0);
  const sy = use.reduce((a, b) => a + b.n * b.y, 0) / wsum, sz = use.reduce((a, b) => a + b.n * b.z, 0) / wsum;
  let sxy = 0, sxx = 0;
  for (const b of use) { sxy += b.n * (b.y - sy) * (b.z - sz); sxx += b.n * (b.y - sy) ** 2; }
  const a = sxy / Math.max(1e-9, sxx);
  // y 가 줄수록 z 가 커지면 뒤로 젖혀진 것 (a < 0)
  const deg = (Math.atan(-a) * 180) / Math.PI;
  return +Math.max(0, Math.min(25, deg)).toFixed(1);
}

// 앞몸통(핸드가드) — 1인칭 왼발이 아래·바깥에서 받치는 자리: {x, y(아래면), z(앞뒤 중심), halfW}
// 총구 쪽 절반을 z 슬라이스로 나눠 (a) 단면 폭, (b) 아래면 y 를 잰다.
// 아래로 길게 매달린 탄창은 "아래면 중앙값"보다 훨씬 낮으므로 걸러진다 (아래면은 중앙값).
function findHandguard(root) {
  const pts = samplePoints(root, 6000);
  if (pts.length < 100) return null;
  let zmin = Infinity, zmax = -Infinity;
  for (const p of pts) { zmin = Math.min(zmin, p.z); zmax = Math.max(zmax, p.z); }
  const L = zmax - zmin;
  const NS = 20;
  const zEnd = zmin + L * 0.55; // 총구 쪽 절반 조금 넘게
  const slices = [];
  for (let i = 0; i < NS; i++) {
    const z0 = zmin + (zEnd - zmin) * (i / NS), z1 = zmin + (zEnd - zmin) * ((i + 1) / NS);
    const sel = pts.filter((p) => p.z >= z0 && p.z < z1);
    if (sel.length < 20) continue;
    let mnx = Infinity, mxx = -Infinity, mny = Infinity;
    for (const p of sel) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mny = Math.min(mny, p.y); }
    slices.push({ z: (z0 + z1) / 2, w: mxx - mnx, x: (mnx + mxx) / 2, y: mny });
  }
  if (!slices.length) return null;
  const bottoms = slices.map((s) => s.y).sort((a, b) => a - b);
  const medBottom = bottoms[Math.floor(bottoms.length / 2)];
  const maxW = Math.max(...slices.map((s) => s.w));
  // 탄창(중앙값보다 훨씬 아래)과 얇은 총열 구간을 뺀 "앞몸통" 구간
  const fore = slices.filter((s) => s.y > medBottom - 0.02 && s.w >= maxW * 0.85);
  const use = fore.length ? fore : slices;
  const z0 = Math.min(...use.map((s) => s.z)), z1 = Math.max(...use.map((s) => s.z));
  // 아래면 = 고른 단면들 중 가장 낮은 곳 (탄창은 위에서 이미 빠졌다)
  return {
    x: 0,
    y: +Math.min(...use.map((s) => s.y)).toFixed(4),
    z: +((z0 + z1) / 2).toFixed(4),
    halfW: +(Math.max(...use.map((s) => s.w)) / 2).toFixed(4),
  };
}

// 모델 정점 표본 (여러 메시 합쳐 최대 max 개)
function samplePoints(root, max) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  let total = 0;
  for (const o of meshes) total += o.geometry.attributes.position.count;
  const step = Math.max(1, Math.ceil(total / max));
  const out = [];
  const v = new THREE.Vector3();
  for (const o of meshes) {
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += step) out.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  }
  return out;
}

// 모델에서 가장 앞쪽(-Z) 끝 점들의 평균 = 총구 위치 (모델 좌표)
function findFrontTip(root) {
  root.updateMatrixWorld(true);
  const pts = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  });
  if (!pts.length) return null;
  let minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const near = pts.filter((p) => p.z < minZ + (maxZ - minZ) * 0.03);
  const x = near.reduce((a, p) => a + p.x, 0) / near.length;
  const y = near.reduce((a, p) => a + p.y, 0) / near.length;
  return { x, y, z: minZ };
}

// 완전히 투명한 부품(코드 모델의 뼈대 받침 root 상자 등)은 재질만 끈다 → 그리지도, 그림자를 내지도 않는다.
// (메시 자체를 끄면 자식 부품까지 사라지므로 재질만)
function hideClearParts(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m && m.transparent && m.opacity === 0) m.visible = false;
    }
  });
}

// 보이는 메시만으로 크기 상자 (재질이 visible:false 인 것 제외)
// SkinnedMesh 는 geometry 의 정점 상자(바인드 자세)가 실제 몸보다 훨씬 작게 나온다
// (Tripo 모델은 뼈 배율이 따로 붙어 있어 1/2 도 안 된다) → 뼈 변형까지 적용한 정점으로 잰다.
function visibleBox(root) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.visible) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.every((m) => m && m.visible === false)) return;
    if (o.isSkinnedMesh) {
      o.skeleton?.update();
      const pos = o.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 6000)); // 6천 점만 재도 충분
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i);
        o.applyBoneTransform(i, v);
        v.applyMatrix4(o.matrixWorld);
        box.expandByPoint(v);
      }
      return;
    }
    if (o.isMesh) box.expandByObject(o);
  });
  return box.isEmpty() ? new THREE.Box3().setFromObject(root) : box;
}

function hasSkin(root) {
  let found = false;
  root.traverse((o) => {
    if (o.isSkinnedMesh) found = true;
  });
  return found;
}

// 애니메이션의 뿌리 이동 제거: Hips 위치 트랙의 첫 프레임 기준 x·z 를 빼서 앞뒤 흘러감만 없앤다 (위아래 통통은 유지).
function stripRootMotion(clip) {
  if (clip.userData?.rootStripped) return;
  clip.userData = clip.userData || {};
  clip.userData.rootStripped = true;
  for (const track of clip.tracks) {
    if (!/\.position$/i.test(track.name) || !/hips/i.test(track.name)) continue;
    const v = track.values;
    const x0 = v[0] || 0;
    const z0 = v[2] || 0;
    for (let i = 0; i + 2 < v.length; i += 3) {
      v[i] -= x0;
      v[i + 2] -= z0;
    }
  }
}
