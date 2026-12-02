import * as THREE from 'three';
import { placeModel } from '../render/MapModels.js';
import { GUN_FEEL } from '../../config/gunfeel.js';
import { EV } from '../../shared/protocol.js';
import { buildCutout } from '../render/PaperCutout.js';
import { texture, img } from '../render/Images.js';
import { vfxSprite } from './Effects.js';
import { WALL_H, VIEW_H } from '../../shared/map/GameMap.js';
import { drawOnTop, seenFrom } from '../render/OnTop.js';
import { MELEE_SWING_SEC } from '../../config/sfx.js';

// 오라 입자 그림: 흰 동그라미, 가운데가 밝고 가장자리로 사라진다 (색은 재질 color 가 입힌다). 몬스터마다 같이 쓴다
let auraDotTex = null;
function auraDot() {
  if (auraDotTex) return auraDotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  auraDotTex = new THREE.CanvasTexture(c);
  return auraDotTex;
}

const CEIL = Math.min(WALL_H - 0.05, VIEW_H); // 몬스터 그림·아이콘은 이 높이를 넘지 않는다 (천장 2배여도 너무 높으면 안 보임)

// 몬스터 = 술래 그림 빌보드. 보는 사람 쪽으로 세로축만 돌린다 (종이 인형처럼 서 있음).
// 빨간 장판(소환 예고), 원거리 탄도 여기서 그린다.

function zoneTexture(boss) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  g.strokeStyle = boss ? 'rgba(255,40,60,0.95)' : 'rgba(230,30,45,0.9)';
  g.lineCap = 'round';
  g.lineWidth = 6;
  // 낙서 원 두 바퀴
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.2; a += 0.12) {
      const r = 112 - k * 10 + Math.sin(a * 7 + k) * 4;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
  }
  if (boss) {
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + i * ((Math.PI * 4) / 5);
      g.lineTo(Math.cos(a) * 96, Math.sin(a) * 96);
    }
    g.stroke();
  } else {
    g.fillStyle = 'rgba(200,20,40,0.35)';
    g.beginPath();
    g.arc(0, 0, 100, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function iconSprite(text, keys = []) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  const ims = keys.map((k) => img('icon.' + k)).filter(Boolean);
  if (ims.length && ims.length === keys.length) {
    const sz = 58;
    const x0 = 64 - (ims.length * sz) / 2;
    ims.forEach((im, i) => g.drawImage(im, x0 + i * sz, 3, sz, sz));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
    s.scale.set(0.9, 0.45, 1);
    return s;
  }
  g.font = '44px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(0.9, 0.45, 1);
  return s;
}

export class MonsterRenderer {
  constructor({ scene, session, palette, attributes, sfx, effects }) {
    this.scene = scene;
    this.session = session;
    this.palette = palette;
    this.attributes = attributes;
    this.sfx = sfx;
    this.effects = effects;
    this.items = new Map();
    this.zones = new Map();
    this.projs = new Map();
    // 소환 원: 사용자 이미지(일반은 투명 배경, 보스는 검은 배경 → 가산 합성), 없으면 코드로 그린 원
    const userBoss = texture('vfx.summon_boss');
    this.zoneTex = { normal: texture('vfx.summon') || zoneTexture(false), boss: userBoss || zoneTexture(true) };
    this.bossAdditive = !!userBoss;
    this.projGeo = new THREE.SphereGeometry(0.22, 12, 10);
    this.barBg = new THREE.SpriteMaterial({ color: 0x1a1414, depthWrite: false });

    this._off = [
      session.on(EV.MSPAWN, (e) => this.add(e)),
      session.on(EV.MDIE, (e) => this.kill(e.id)),
      session.on(EV.MHIT, (e) => this.flash(e.id)),
      session.on(EV.PENDING, (e) => this.addZone(e)),
    ];
    for (const [id, meta] of session.monsterMeta) this.add({ id, ...meta });
  }

  dispose() {
    this._off.forEach((f) => f());
  }

  add(e) {
    if (this.items.has(e.id)) return;
    const st = e.st;
    const cut = buildCutout(e.strokes, this.palette);
    const tex = new THREE.CanvasTexture(cut.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const s = st.height / cut.bbox.h;
    const pw = cut.canvas.width * s, ph = cut.canvas.height * s;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    whiteFlash(mat); // 맞으면 그림 모양 그대로 하얗게 (mat.userData.flash.value 0~1)
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
    const baseY = st.flyY ?? (st.fly ? 3 : 0);
    plane.position.y = baseY - cut.pad * s + ph / 2;
    const group = new THREE.Group();
    group.add(plane);
    group.position.set(e.x, 0, e.z);

    // 그림자
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(Math.max(0.4, st.width * 0.4), 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    // 속성 오라
    const auraColor = new THREE.Color(st.attrs[0] ? this.attributes[st.attrs[0].key].aura : '#efe7d6'); // 기본(속성 없음)은 종이색
    const n = 16;
    const pos = new Float32Array(n * 3);
    // 2026-11-29: 네모 점으로 보이던 것 → 둥글고 가장자리가 흐린 입자(auraDot) + 올라가며 나타났다 사라짐(점마다 밝기, 가산이라 어두울수록 옅다)
    const aura = new THREE.Points(
      new THREE.BufferGeometry()
        .setAttribute('position', new THREE.BufferAttribute(pos, 3))
        .setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)),
      new THREE.PointsMaterial({ color: auraColor, map: auraDot(), vertexColors: true, size: st.kind === 'normal' ? 0.22 : 0.45, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    group.add(aura);
    let aura2 = null;
    if (st.attrs[1]) {
      aura2 = aura.clone();
      aura2.material = aura.material.clone();
      aura2.material.color = new THREE.Color(this.attributes[st.attrs[1].key].aura);
      aura2.geometry = aura.geometry.clone();
      group.add(aura2);
    }

    // 머리 위: 속성 아이콘 + HP 막대
    const icons = st.attrs.map((a) => this.attributes[a.key].icon).join('');
    const icon = iconSprite(icons, st.attrs.map((a) => a.key));
    icon.position.y = Math.min(baseY + st.height + 0.55, CEIL - 0.3);
    group.add(drawOnTop(icon));
    const barW = Math.max(0.9, Math.min(2.4, st.width));
    const bg = new THREE.Sprite(this.barBg);
    bg.scale.set(barW + 0.06, 0.13, 1);
    bg.position.y = Math.min(baseY + st.height + 0.2, CEIL - 0.65);
    const fg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xe0303f, depthWrite: false }));
    fg.center.set(0, 0.5);
    fg.scale.set(barW, 0.09, 1);
    fg.position.set(-barW / 2, bg.position.y, 0);
    const bar = new THREE.Group();
    bar.add(bg, fg);
    bar.visible = false;
    group.add(drawOnTop(bar, 31));
    // 빨간 막대는 늘 검은 바탕 다음에 (2026-11-30: 같은 순서면 둘 다 반투명 스프라이트라 거리순으로 그려져,
    // 각도에 따라 바탕이 막대를 덮어 체력바가 까맣게만 보였다)
    fg.renderOrder = 32;

    this.scene.add(group);
    this.items.set(e.id, {
      id: e.id, group, plane, mat, st, baseY, planeY: plane.position.y, ph, aura, aura2, bar, fg, barW, icon, shadow,
      born: performance.now(), flashT: 0, hitT: 0, hitSide: 1, dying: 0, phase: Math.random() * 10, lastX: e.x, lastZ: e.z,
      inkHex: mainInk(e.strokes, this.palette), // 맞을 때 튀는 잉크 색 = 그림에서 가장 많이 쓴 색
    });
    this.removeZone(e.id);
    this.effects?.puff(e.x, e.z, st.kind !== 'normal');
    this.sfx.play('spawn', e);
  }

  kill(id) {
    const it = this.items.get(id);
    if (!it || it.dying) return;
    it.dying = performance.now();
    this.sfx.play('kill', it.group.position);
  }

  // 맞음: 하얗게 번쩍 + (hit 이 있으면) 그 자리에서 종이·잉크 튐, 카드 흔들림 (2026-12-02 사용자)
  flash(id, hit = null) {
    const it = this.items.get(id);
    if (!it) return;
    it.flashT = 1;
    if (!hit) return;
    it.hitT = 1;
    // 화면에서 총알이 몬스터 가운데 왼쪽·오른쪽 어디를 맞혔나 → 그 반대로 휘청
    const g = it.group.position;
    it.hitSide = (hit.point.x - g.x) * hit.dir.z - (hit.point.z - g.z) * hit.dir.x >= 0 ? 1 : -1;
    this.effects?.hitBurst(hit.point, hit.dir, it.inkHex);
    if (it.st.kind !== 'normal') this.effects?.bossHit(hit.point.clone().addScaledVector(hit.dir, -0.3), it.st.width); // 보스·초대형: 그림 스티커 펑 (카드 조금 앞에)
  }

  addZone(e) {
    const tex = e.kind === 'normal' ? this.zoneTex.normal : this.zoneTex.boss;
    const r = e.kind === 'normal' ? e.r + 0.4 : e.r + 1.5;
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(r, 40),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9, blending: e.kind !== 'normal' && this.bossAdditive ? THREE.AdditiveBlending : THREE.NormalBlending }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(e.x, 0.04, e.z);
    // 멀리서도 잘 보이게 반투명 빨간 바닥을 원 밑에 깐다
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.92, 40),
      new THREE.MeshBasicMaterial({ color: 0xd01828, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    fill.position.z = -0.005; // 원 메시가 눕혀져 있어서 로컬 z 가 위쪽
    mesh.add(fill);
    this.scene.add(mesh);
    // 조명은 쓰지 않는다 (조명 개수가 바뀌면 화면이 끊김) — 빨간 바닥이 빛 역할
    this.zones.set(e.id, { mesh, until: performance.now() + e.delay * 1000 + 400 });
    this.sfx.play('pending', e);
  }

  removeZone(id) {
    const z = this.zones.get(id);
    if (!z) return;
    this.scene.remove(z.mesh);
    z.mesh.geometry.dispose();
    this.zones.delete(id);
  }

  // 총알 판정용 원기둥 목록
  targets() {
    const out = [];
    for (const it of this.items.values()) {
      if (it.dying) continue;
      // 높이: 그림은 baseY 에 있고 몸(group)이 날아오르거나 경사를 따라 올라간 만큼 더한다 (2026-12-02: 떠 오른 몬스터의 맞는 범위가 땅에 남아 있었음)
      const y0 = it.baseY + it.group.position.y;
      out.push({ id: it.id, x: it.group.position.x, z: it.group.position.z, r: Math.max(0.35, it.st.width * 0.42), y0, y1: y0 + it.st.height });
    }
    return out;
  }

  update(dt, camera, time) {
    const now = performance.now();
    for (const it of [...this.items.values()]) {
      const g = it.group;
      if (it.dying) {
        const k = (now - it.dying) / 450;
        if (k >= 1) {
          this.scene.remove(g);
          it.mat.map.dispose();
          this.items.delete(it.id);
          continue;
        }
        it.plane.scale.set(1 + k * 0.4, Math.max(0.01, 1 - k), 1);
        it.plane.rotation.z = k * 0.8;
        it.mat.opacity = 1 - k;
        it.mat.color.setRGB(1 + k * 2, 1 + k * 2, 1 + k * 2);
        continue;
      }
      const p = this.session.monsterPos(it.id);
      if (p) {
        g.position.x = p.x;
        g.position.z = p.z;
        // 높이: 나는 몬스터는 방장이 보낸 발 높이(높은 곳 플레이어를 따라 날아오름, 2026-11-30), 그림은 baseY 에 있으니 그 차만큼 올린다.
        //  걷는 몬스터는 경사(계단) 높이 — 방장 MonsterSystem 과 같은 계산
        const map = this.session.map;
        if (it.st.fly && p.y != null) {
          g.position.y = p.y - it.baseY;
          it.shadow.position.y = map.groundAt(p.x, p.z, 0.2, p.y) + 0.02 - g.position.y; // 그림자는 바로 밑 바닥·소품 윗면에
        }
        else if (!it.st.fly && map.ramps?.length) g.position.y = map.rampGroundAt(p.x, p.z, g.position.y);
        // 체력바·아이콘은 맨 위에 그리되(박혀 잘리지 않게) 벽에 가리면 숨긴다 (OnTop)
        const seen = seenFrom(this.session.map, camera, p.x, p.z);
        it.bar.visible = seen && p.hp < p.maxHp && it.st.kind === 'normal';
        it.icon.visible = seen;
        it.fg.scale.x = it.barW * Math.max(0, p.hp / p.maxHp);
        // 돌진·공격이 시작되는 순간 소리 (깃발이 꺼져 있다가 켜질 때만)
        if (p.flags & 1 && !(it.flags & 1)) this.sfx.play('dash', g.position);
        // 근접 공격은 닿아 있는 동안 계속 → 휘두르는 소리를 간격마다 (config/sfx.js MELEE_SWING_SEC)
        if (p.flags & 2 && now - (it.swingAt || 0) > MELEE_SWING_SEC * 1000) {
          it.swingAt = now;
          this.sfx.play('mon_attack', g.position);
        }
        it.flags = p.flags;
      }
      // 세로축 빌보드
      g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
      const moved = Math.hypot(g.position.x - it.lastX, g.position.z - it.lastZ) / Math.max(dt, 1e-3);
      it.lastX = g.position.x;
      it.lastZ = g.position.z;
      const t = time + it.phase;
      const born = Math.min(1, (now - it.born) / 350);
      const pop = born < 1 ? Math.sin(born * Math.PI * 0.5) * (1 + Math.sin(born * Math.PI) * 0.25) : 1;
      const dashing = it.flags & 1;
      const attacking = it.flags & 2;
      let sx = 1, sy = 1, lean = 0, bob = Math.sin(t * 3) * 0.03 * it.st.height;
      if (moved > 0.4) {
        lean = Math.sin(t * 10) * 0.09; // 뒤뚱뒤뚱
        sy = 1 + Math.abs(Math.sin(t * 10)) * 0.05;
      }
      if (attacking) sx = 1 + Math.abs(Math.sin(t * 12)) * 0.15;
      if (dashing) {
        sx = 1.25;
        sy = 0.8;
      }
      if (it.st.fly) bob += Math.sin(t * 5) * 0.25;
      // 맞은 흔들림: 납작해졌다 펴지며 휘청 — 스프링처럼 두 번 출렁 (GUN_FEEL.monsterHit)
      if (it.hitT > 0) {
        const H = GUN_FEEL.monsterHit;
        it.hitT = Math.max(0, it.hitT - dt / H.wobbleSec);
        const w = Math.sin((1 - it.hitT) * Math.PI * 2) * it.hitT;
        sx *= 1 + H.squash * w;
        sy *= 1 - H.squash * 0.8 * w;
        lean += H.tilt * w * it.hitSide;
      }
      it.plane.scale.set(sx * pop, sy * pop, 1);
      it.plane.rotation.z = lean;
      it.plane.position.y = it.planeY + bob;
      // 흔들림·등장 연출로 커져도 천장 위로 못 나간다 (높은 곳으로 날아오른 몬스터는 진짜 천장까지)
      const cap = (g.position.y > 0.01 ? WALL_H - 0.05 : CEIL) - g.position.y;
      const top = it.plane.position.y + (it.ph * sy * pop) / 2;
      if (top > cap) it.plane.position.y -= top - cap;
      // 맞으면 하얗게 번쩍 (바로 하얗게 → hitFlashSec 동안 빠짐)
      it.flashT = Math.max(0, it.flashT - dt / GUN_FEEL.hitFlashSec);
      it.mat.userData.flash.value = it.flashT * 0.9;
      // 오라 입자
      for (const a of [it.aura, it.aura2]) {
        if (!a) continue;
        const arr = a.geometry.attributes.position.array;
        const n = arr.length / 3;
        const R = Math.max(0.5, it.st.width * 0.55);
        const off = a === it.aura2 ? Math.PI / n : 0;
        const col = a.geometry.attributes.color.array;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + t * 0.8 + off;
          const k = (t * 0.6 + i * 0.37) % 1; // 0 = 발밑, 1 = 머리 위
          arr[i * 3] = Math.cos(ang) * R;
          arr[i * 3 + 1] = it.baseY + k * it.st.height;
          arr[i * 3 + 2] = Math.sin(ang) * R;
          const fade = Math.sin(Math.PI * k); // 발밑에서 생겨 위에서 사라진다
          col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = fade;
        }
        a.geometry.attributes.position.needsUpdate = true;
        a.geometry.attributes.color.needsUpdate = true;
      }
    }

    // 빨간 장판
    for (const [id, z] of [...this.zones]) {
      if (now > z.until) {
        this.removeZone(id);
        continue;
      }
      z.mesh.rotation.z += dt * 1.2;
      const pulse = 0.6 + Math.sin(time * 10) * 0.3;
      z.mesh.material.opacity = pulse;
    }

    // 원거리 탄
    const live = this.session.projectiles;
    for (const [id, m] of [...this.projs]) {
      if (!live.has(id)) {
        this.sfx.play('proj_hit', m.position); // 탄이 끝난 자리 (맞았거나 벽에 닿음)
        this.scene.remove(m);
        this.projs.delete(id);
      }
    }
    for (const [id, p] of live) {
      let m = this.projs.get(id);
      if (!m) {
        const color = this.attributes[p.color]?.aura || '#ffffff';
        const flat = vfxSprite('vfx.proj_' + p.color, 1.0) || new THREE.Mesh(this.projGeo, new THREE.MeshBasicMaterial({ color }));
        // 보스·거인 탄은 3D 모델: 번갈아 연필 창 / 잉크 폭탄 (못 받으면 원래 그림)
        if (p.boss) {
          const pencil = id % 2 === 0;
          const model = placeModel(pencil ? 'boss_pencil' : 'boss_inkbomb', { fallback: flat });
          m = new THREE.Group();
          m.add(model);
          m.userData = { model, pencil, vel: new THREE.Vector3(p.vx, p.vy, p.vz) };
          if (pencil) model.rotation.y = Math.PI / 2; // 연필 끝(-X)이 날아가는 쪽(+Z)으로
        } else m = flat;
        this.scene.add(m);
        this.projs.set(id, m);
        this.sfx.play('mon_throw', p);
      }
      const age = (now - p.born) / 1000;
      if (age > p.ttl + 0.3) {
        live.delete(id);
        continue;
      }
      m.position.set(p.x + p.vx * age, p.y + p.vy * age, p.z + p.vz * age);
      if (m.isSprite) m.material.rotation += dt * 6;
      else if (m.userData.vel) {
        if (m.userData.pencil) m.lookAt(m.position.x + p.vx, m.position.y + p.vy, m.position.z + p.vz);
        else m.userData.model.rotation.x += dt * 8;
      }
    }
  }

  bossInfo() {
    for (const it of this.items.values()) {
      if (it.st.kind !== 'normal' && !it.dying) {
        const p = this.session.monsterPos(it.id);
        if (p) return { hp: p.hp, maxHp: p.maxHp, kind: it.st.kind, attrs: it.st.attrs };
      }
    }
    return null;
  }
}

// 재질에 '하얗게 번쩍' 한 줄을 끼운다: 마지막 색을 흰색 쪽으로 섞음 (검은 잉크 그림도 하얗게 보인다)
function whiteFlash(mat) {
  const u = { value: 0 };
  mat.userData.flash = u;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlash = u;
    sh.fragmentShader = 'uniform float uFlash;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uFlash);');
  };
  mat.customProgramCacheKey = () => 'whiteFlash';
}

// 그림에서 가장 많이 쓴 색 (획 길이 기준) — 맞을 때 튀는 잉크 색 (2026-12-02)
function mainInk(strokes, palette) {
  const sum = new Map();
  for (const s of strokes || []) {
    // 그림 색과 같은 규칙 (PaperCutout): c 0 = 검정, rgb 가 있으면 그 색 (2026-12-02: 검은 그림인데 흰 잉크가 튀던 것)
    const hex = s.c === 0 ? 0x1d1b22 : s.rgb != null && s.rgb >= 0 ? s.rgb : parseInt((palette[s.c]?.hex || '#1d1b22').slice(1), 16);
    sum.set(hex, (sum.get(hex) || 0) + (s.p?.length || 0) * (s.w || 1));
  }
  let best = 0x1d1b22, n = -1;
  for (const [hex, v] of sum) if (v > n) (best = hex), (n = v);
  return best;
}
