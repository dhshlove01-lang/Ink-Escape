import { applyViewmodelLook } from './ViewmodelLook.js';
import { themeFor } from '../../config/themes.js';
import * as THREE from 'three';
import { EV, MSG, PSTATE, STATUS_BIT } from '../../shared/protocol.js';
import { el, Banner } from '../ui/dom.js';
import { WorldRenderer } from '../render/WorldRenderer.js';
import { CEILING_LAYER } from './SceneBuilder.js';
import { WALL_H } from '../../shared/map/GameMap.js';
import { FpsController } from './FpsController.js';
import { DeathFx } from './DeathFx.js';
import { Weapon } from './Weapon.js';
import { FrameRenderer } from '../render/FrameRenderer.js';
import { CameraRecoil, FovPunch, CrosshairBloom } from './GunFeel.js';
import { Shells } from './Shells.js';
import { Hud } from './Hud.js';
import { surfaceAt } from './surface.js';
import { t } from '../i18n.js';
import { gfx } from '../render/GraphicsSettings.js';
import { moveMult, jumps, pierceTargets } from '../../shared/augmentMath.js';
import { augName } from '../ui/AugmentPicker.js';
import { STEP_STRIDE, LAND_MIN_VY } from '../../config/sfx.js';
import { nearestLever } from '../../shared/gates.js';

// 플레이어 1인칭 화면. 하위 부품을 조립하고 입력·네트워크를 잇는다.

const _look = new THREE.Vector3();

export class PlayerView {
  constructor({ parent, session, balance, palette, attributes, sfx }) {
    this.session = session;
    this.b = balance;
    this.sfx = sfx;
    this.active = true;
    this.root = el('div', { class: 'view player-view' });
    parent.append(this.root);

    this.renderer = new THREE.WebGLRenderer({ antialias: gfx.preset.antialias });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.root.append(this.renderer.domElement);
    // 그림체 한 문: 기본은 선 없는 렌더 + 후처리, '잉크 선'을 켜면 예전 잉크 만화 (render/FrameRenderer.js)
    this.fx = new FrameRenderer(this.renderer, { ink: { fadeNear: 30, fadeFar: 75 }, post: themeFor(session.map.id).post }); // 맵 테마 후처리 값(밝은 미술실)

    this.view3d = new WorldRenderer({ session, palette, attributes, balance, sfx, skipPlayerId: session.me });
    this.scene = this.view3d.scene;
    this.effects = this.view3d.effects;
    this.monsters = this.view3d.monsters;
    this.remotes = this.view3d.remotes;
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
    this.scene.add(this.camera);
    this.camera.layers.enable(CEILING_LAYER); // 플레이어만 천장을 본다

    const animal = session.animalOf(session.me);
    this.ctrl = new FpsController({ camera: this.camera, dom: this.renderer.domElement, map: session.map, balance });
    this.ctrl.onAirJump = () => this.sfx.play('boing'); // 2단 점프 '뽀잉~' (2026-12-02 사용자)
    this.ctrl.onJump = () => this.sfx.play('jump');
    this.ctrl.onLand = (vy) => vy >= LAND_MIN_VY && this.sfx.play('land');
    const me0 = session.roster.players.findIndex((p) => p.id === session.me);
    const ang = (Math.max(0, me0) / Math.max(1, session.playerCount)) * Math.PI * 2;
    this.ctrl.setPosition(session.map.spawn.x + Math.cos(ang) * 2, session.map.spawn.z + Math.sin(ang) * 2);

    // 총 타격감 (config/gunfeel.js · balance.gun.recoil/spread): 카메라 반동·FOV 펀치·크로스헤어 블룸·탄피
    this.recoil = new CameraRecoil(balance.gun.recoil);
    this.ctrl.recoil = this.recoil;
    this.fovPunch = new FovPunch(this.camera);
    this.bloom = new CrosshairBloom();
    this.shells = new Shells({ scene: this.scene });
    this.deathFx = new DeathFx({ root: this.root, canvas: this.renderer.domElement }); // 쓰러질 때 낙서체 연출 (2026-12-01)
    this.weapon = new Weapon({
      balance,
      camera: this.camera,
      animal,
      sfx,
      raycast: (o, d, r) => this.raycast(o, d, r),
      onShot: (s) => this.onShot(s),
      getAug: () => session.augOf(session.me),
      spread: () => this.bloom.spreadRad(this.camera, this.renderer.domElement.clientHeight || 800, balance.gun.spread),
      onFire: () => {
        this.recoil.fire();
        this.fovPunch.fire();
        this.bloom.fire();
        this.shells.eject(this.camera);
      },
    });
    applyViewmodelLook(this.weapon, this.renderer, themeFor(session.map.id)); // 1인칭 총 조명·반사를 맵 테마에 맞춤
    this.hud = new Hud(this.root, session, attributes, balance);
    this.banner = new Banner(this.root);
    // (2026-12-02 사용자: "클릭하면 게임 시작" 안내 화면은 없앰 — 화면을 누르면 바로 마우스가 잡힌다. 조작법은 시작 화면 · ? 가이드)

    this.spectateIdx = 0;
    this.revTarget = null;
    this.sendAcc = 0;
    this.time = 0;
    this.bindInput();
    this.bindEvents();
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this._offGfx = gfx.onChange(this.onResize);
    this.resize();
  }

  bindInput() {
    const dom = this.renderer.domElement;
    this._down = (e) => {
      if (!this.active) return;
      this.sfx.unlock();
      if (!this.ctrl.locked) {
        this.ctrl.lock();
        return;
      }
      if (e.button === 0) this.weapon.trigger = true;
      if (this.isDead()) this.spectateIdx++;
    };
    this._up = (e) => {
      if (e.button === 0) this.weapon.trigger = false;
    };
    this._key = (e) => {
      if (!this.active || e.repeat) return;
      if (e.code === 'KeyR') this.weapon.reload(this.time);
      if (e.code === 'KeyG') this.throwGrenade();
    };
    dom.addEventListener('mousedown', this._down);
    window.addEventListener('mouseup', this._up);
    window.addEventListener('keydown', this._key);
  }

  bindEvents() {
    const s = this.session;
    const name = (id) => s.nameOf(id);
    this._off = [
      s.on(EV.MDIE, (e) => {
        if (e.by !== s.me) return;
        this.hud.hit(true); // 처치 한 발: 빨간 히트마커 + 높은 소리
        this.sfx.play('hitKill');
      }),
      s.on(EV.BOSS, (e) => {
        this.banner.show(t(e.kind === 'giant' ? 'player.giantAppear' : 'player.bossAppear', { icons: e.icons }), { kind: 'boss', ms: 3000, icon: e.kind === 'giant' ? 'ann.giant' : 'ann.boss' });
        this.sfx.play('boss');
        this.hud.redAlert(2200);
      }),
      s.on(EV.ONE_MIN, () => {
        this.sfx.play('siren');
        this.banner.show(t('player.oneMin'), { kind: 'warn', icon: 'ann.onemin' });
      }),
      // 어느 문인지는 글씨로 알려 주지 않는다 (2026-12-01 사용자) — 빛기둥만 서고, 열릴 때 "문이 열렸다!"
      s.on(EV.DOOR_OPEN, () => {
        this.sfx.play('door');
        this.banner.show(t('player.doorOpen'), { kind: 'boss', ms: 3500, icon: 'ann.door' });
      }),
      s.on(EV.PDEATH, (e) => {
        if (e.id === s.me) {
          this.sfx.play('poof'); // 쓰러질 때 '펑' (예전 death 소리 대신, 2026-12-01)
          this.deathFx.start(this.camera);
        } else {
          if (e.x != null) this.sfx.play('poof', { x: e.x, z: e.z }); // 남이 쓰러지면 거리만큼 작게
          this.banner.show(t('player.downed', { name: name(e.id) }), { kind: 'warn', ms: 1800, icon: 'ann.down' });
        }
      }),
      s.on(EV.PREVIVE, (e) => {
        this.sfx.play('revive');
        this.banner.show(e.id === s.me ? t('player.revivedMe', { name: name(e.by) }) : t('player.revivedOther', { by: name(e.by), name: name(e.id) }), { kind: 'good', ms: 2000, icon: 'ann.revive' });
      }),
      s.on(EV.PRESPAWN, (e) => {
        if (e.id !== s.me) return;
        this.ctrl.setPosition(e.x, e.z);
        this.sfx.play('revive');
        this.banner.show(t('player.respawn', { n: Math.max(0, s.myPlayer()?.lives ?? 0) }), { kind: 'good', icon: 'ann.respawn' }); // 12-03 사용자 '남은 목숨 @'
      }),
      s.on(EV.PESCAPE, (e) => this.banner.show(t('player.escaped', { name: name(e.id) }), { kind: 'good', icon: 'ann.escape' })), // 승리 소리는 판이 끝날 때 (App.endMatch)
      s.on(EV.PDAMAGE, (e) => e.id === s.me && this.sfx.play('hurt')),
      // 준비 시간 · 잉크병 (2026-11-30): 끝나면 가운데로 모여 시작
      s.on(EV.PREP_END, (e) => {
        const p = e.pos?.[s.me];
        if (p) this.ctrl.setPosition(p[0], p[1]);
        this.banner.show(t('hud.prepEnd'), { kind: 'boss', ms: 2600, icon: 'ann.start' });
      }),
      s.on(EV.WELL_GONE, (e) => {
        this.sfx.play('well_gone');
        this.banner.show(t('player.wellErased', { name: name(e.by) }), { kind: 'good', ms: 1800, icon: 'ann.well_erased' });
      }),
      // 구급 상자 · 레벨업 (2026-11-30)
      s.on(EV.SUPPLY, () => this.banner.show(t('supply.drop'), { kind: 'good', ms: 3500, icon: 'ann.drop' })),
      s.on(EV.SUPPLY_TAKE, (e) => {
        if (!(e.heal > 0)) return;
        if (e.by === s.me) this.sfx.play('heal');
        this.banner.show(t('supply.medkit', { name: name(e.by), n: e.heal }), { kind: 'good', ms: 1800, icon: 'ann.medkit' });
      }),
      s.on(EV.LEVEL, (e) => {
        if (e.id !== s.me) return;
        this.sfx.play('levelup');
        this.banner.show(t('hud.levelUp', { n: e.level }), { kind: 'good', ms: 2200, icon: 'ann.levelup' });
      }),
      s.on(EV.AUG, (e) => {
        if (e.side !== 'player') return;
        if (e.id === s.me) {
          const a = s.augOf(s.me);
          this.ctrl.moveMult = moveMult(this.b, a);
          this.ctrl.maxJumps = jumps(a);
          this.hud.setAugments(a);
        } else this.banner.show(t('supply.got', { name: name(e.id), aug: augName(e.key) }), { kind: 'info', ms: 1800, icon: 'aug.' + e.key });
      }),
      s.on(EV.HEART, (e) => {
        if (e.id === s.me) this.sfx.play('heart');
        this.banner.show(t('supply.heart', { name: name(e.id) }), { kind: 'good', ms: 2200, icon: 'aug.heart' });
      }),
    ];
  }

  // 내 소리: 듣는 위치, 발소리(걸은 거리마다), 상태 이상이 걸리는 순간
  updateSounds(me, alive) {
    const c = this.ctrl;
    // 듣는 자리·방향 = 지금 화면 카메라 (관전 중이면 보고 있는 사람 쪽) — 방향 소리 (2026-12-02)
    const cam = this.camera;
    cam.getWorldDirection(_look);
    this.sfx.setListener(cam.position.x, cam.position.z, Math.atan2(-_look.x, -_look.z), cam.position.y);
    const moved = this._stepPos ? Math.hypot(c.x - this._stepPos.x, c.z - this._stepPos.z) : 0;
    this._stepPos = { x: c.x, z: c.z };
    if (alive && this.active && c.onGround && moved < 2) {
      this._stepDist = (this._stepDist || 0) + moved;
      const stride = c.running && c.moving ? STEP_STRIDE.run : STEP_STRIDE.walk;
      if (this._stepDist >= stride) {
        this._stepDist = 0;
        this.sfx.play('step');
      }
    }
    const bits = me?.bits || 0;
    const on = bits & ~(this._bits || 0);
    this._bits = bits;
    if (on & STATUS_BIT.BURN) this.sfx.play('burn');
    if (on & STATUS_BIT.POISON) this.sfx.play('poison');
    if (on & STATUS_BIT.SLOW) this.sfx.play('slow');
  }

  setActive(on) {
    this.active = on;
    this.root.hidden = !on;
    this.ctrl.enabled = on;
    if (on) this.ctrl.lock(); // 키(Tab)를 누른 직후라 브라우저가 허락하면 바로 마우스 잠금 — 안 되면 화면 한 번 누르기
    if (!on) {
      this.weapon.trigger = false;
      if (this.ctrl.locked) document.exitPointerLock?.();
    }
  }

  isDead() {
    const me = this.session.myPlayer();
    return me && me.st !== PSTATE.ALIVE;
  }

  resize() {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(gfx.pixelRatio(w)); // 큰 화면은 덜 촘촘히 그려 늘려 보여 줌 (GPU 부담 = 픽셀 수)
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.weapon?.resize(w / h);
  }

  raycast(origin, dir, range) {
    let best = range;
    let monsterId = null;
    const hits = []; // 벽 앞의 몬스터들 [{ id, tt }] (관통 탄)
    best = this.session.map.shotDistance(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, best); // 벽·키 큰 소품 (높이까지 봄)
    if (dir.y < -1e-6) best = Math.min(best, -origin.y / dir.y);
    if (dir.y > 1e-6) best = Math.min(best, (WALL_H - origin.y) / dir.y); // 천장
    const a = dir.x * dir.x + dir.z * dir.z;
    if (a > 1e-8) {
      for (const tg of this.monsters.targets()) {
        const ox = origin.x - tg.x, oz = origin.z - tg.z;
        const b = 2 * (ox * dir.x + oz * dir.z);
        const c = ox * ox + oz * oz - tg.r * tg.r;
        const disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const sq = Math.sqrt(disc);
        // 원기둥(옆면) 안 구간 [t0, t1] ∩ 높이 구간 [y0, y1] — 위에서 비스듬히 쏘면 머리 위로 들어가 몸통에서 만난다 (2026-12-02)
        let t0 = Math.max(0, (-b - sq) / (2 * a)), t1 = (-b + sq) / (2 * a);
        if (Math.abs(dir.y) > 1e-6) {
          const ya = (tg.y0 - origin.y) / dir.y, yb = (tg.y1 - origin.y) / dir.y;
          t0 = Math.max(t0, Math.min(ya, yb));
          t1 = Math.min(t1, Math.max(ya, yb));
        } else if (origin.y < tg.y0 || origin.y > tg.y1) continue;
        if (t1 < t0 || t0 >= best) continue;
        hits.push({ id: tg.id, tt: t0 });
      }
    }
    hits.sort((a, b) => a.tt - b.tt);
    // 관통 탄이면 두 마리까지, 아니면 맨 앞 한 마리
    const taken = hits.slice(0, pierceTargets(this.b, this.session.augOf(this.session.me)));
    if (taken.length) {
      best = taken[taken.length - 1].tt;
      monsterId = taken[0].id;
    }
    return { point: origin.clone().addScaledVector(dir, best), monsterId, monsterIds: taken.map((h) => h.id), dist: best };
  }

  onShot({ origin, muzzle, point, monsterId, monsterIds = monsterId ? [monsterId] : [] }) {
    this.effects.muzzle(muzzle, 0.375); // 총알 궤적 선은 그리지 않는다 (2026-11-27 사용자 지시: 레이저 같은 긴 선 제거)
    if (!monsterId) {
      const dir = new THREE.Vector3().subVectors(point, origin).normalize();
      const s = surfaceAt(this.session.map, point, dir);
      if (s) this.effects.bulletHole(point, s.normal, s.kind, dir);
    }
    this.effects.spark(point, monsterId ? 0xff5050 : 0xffe0a0);
    if (monsterId) {
      for (const id of monsterIds) {
        this.session.send({ t: MSG.HIT, id });
        this.monsters.flash(id, { point, dir: new THREE.Vector3().subVectors(point, origin).normalize() }); // 서버 응답을 기다리지 않고 바로 번쩍 + 종이·잉크 튐·흔들림
      }
      this.hud.hit(false);
      this.sfx.play('hit');
    }
    const r = (v) => Math.round(v * 100) / 100;
    this.session.send({ t: MSG.SHOT, a: [r(muzzle.x), r(muzzle.y), r(muzzle.z)], b: [r(point.x), r(point.y), r(point.z)] });
  }

  throwGrenade() {
    const me = this.session.myPlayer();
    if (!me || me.st !== PSTATE.ALIVE || me.gren <= 0) return;
    const o = new THREE.Vector3(), d = new THREE.Vector3();
    this.camera.getWorldPosition(o);
    this.camera.getWorldDirection(d);
    const hit = this.raycast(o, d, this.b.grenade.throwRange);
    const back = hit.dist > 0.6 ? hit.point.clone().addScaledVector(d, -0.5) : hit.point;
    this.session.send({ t: MSG.GRENADE, x: back.x, z: back.z });
  }

  // 가까운 시체 부활 (E 길게)
  updateRevive(me) {
    const holding = this.ctrl.keys.has('KeyE') && this.active;
    let prompt = null, ring = 0, target = null;
    if (me && me.st === PSTATE.ALIVE) {
      let best = null, bd = this.b.match.reviveRange;
      for (const c of this.remotes.corpses()) {
        const d = Math.hypot(c.x - this.ctrl.x, c.z - this.ctrl.z);
        if (d <= bd) {
          bd = d;
          best = c;
        }
      }
      if (best) {
        if (best.revIn > 0) prompt = t('player.reviveWait', { n: Math.ceil(best.revIn) });
        else if (me.revLeft <= 0) prompt = t('player.noRevives');
        else {
          prompt = t('player.reviveHold', { name: this.session.nameOf(best.id), n: me.revLeft });
          if (holding) {
            target = best.id;
            ring = best.prog;
          }
        }
      }
    }
    if (target !== this.revTarget) {
      this.revTarget = target;
      this.session.send({ t: MSG.REVIVE, target });
    }
    if (prompt) return { prompt, ring: target ? Math.max(0.02, ring) : 0 };
    return this.updateErase(me, holding); // 근처에 살릴 팀원이 없으면 잉크병 지우기 (같은 E 키)
  }

  // 가까운 잉크병 지우기 (E 길게, 2026-11-30) — 진행도는 방장이 계산(snap 의 er), 맞거나 움직이면 방장이 취소
  updateErase(me, holding) {
    let prompt = null, target = null;
    if (me && me.st === PSTATE.ALIVE && !(this.session.prepLeft > 0)) {
      let best = null, bd = this.b.inkwell.eraseRange;
      for (const [id, w] of this.session.wells) {
        const d = Math.hypot(w.x - this.ctrl.x, w.z - this.ctrl.z);
        if (d <= bd) (bd = d), (best = id);
      }
      if (best != null) {
        prompt = t('player.eraseHold');
        if (holding) target = best;
      }
    }
    if (target !== this.eraseTarget) {
      this.eraseTarget = target;
      if (target != null) this.sfx.startLoop('well_erase'); // 지우는 동안 박박 (방장이 취소해도 손을 떼면 멈춤)
      else this.sfx.stopLoop('well_erase');
      this.session.send({ t: MSG.ERASE, id: target });
    }
    if (!prompt) return this.updateLever(me, holding); // 근처에 병도 없으면 레버 문 (같은 E 키)
    return { prompt, ring: target != null ? Math.max(0.02, me?.er || 0) : 0 };
  }

  // 레버 문 (2026-12-03 미로): E 를 누르는 순간 한 번 당김 — 거리·대기시간은 방장이 다시 검사 (GateSystem)
  updateLever(me, holding) {
    const pressed = holding && !this._leverHeld;
    this._leverHeld = holding;
    if (!me || me.st !== PSTATE.ALIVE) return { prompt: null, ring: 0 };
    const near = nearestLever(this.session.map, this.ctrl.x, this.ctrl.z, this.b.gate.reach);
    if (!near) return { prompt: null, ring: 0 };
    const [closed, wait] = this.session.latest?.gt?.[near.gate] || [0, 0];
    if (wait > 0) return { prompt: t('player.leverWait', { n: Math.ceil(wait) }), ring: 0 };
    if (pressed) this.session.send({ t: MSG.LEVER, i: near.gate });
    return { prompt: t(closed ? 'player.leverOpen' : 'player.leverClose'), ring: 0 };
  }

  update(dt) {
    this.time += dt;
    const me = this.session.myPlayer();
    const alive = !me || me.st === PSTATE.ALIVE;
    // 지우개 수류탄이 하나 늘면 '철컥' (충전 끝 · 2026-12-03)
    if (me && this._gren != null && me.gren > this._gren && alive) this.sfx.play('gren_ready');
    this._gren = me?.gren ?? null;

    let center = null;
    if (alive) {
      this.deathFx.stop(); // 살아나면 연출 없이 바로 (사용자)
      this.camera.rotation.z = 0;
      this.ctrl.enabled = this.active;
      this.ctrl.update(dt, { slow: me?.slow || 0 });
    } else {
      this.weapon.trigger = false;
      this.deathFx.update(dt, this.camera);
      if (!this.deathFx.falling) center = this.spectate(me); // 쓰러지는 동안은 내 자리 카메라
    }
    this.updateSounds(me, alive);
    this.weapon.update(dt, this.time, { canFire: alive && this.active && this.ctrl.locked, moving: this.ctrl.moving });
    this.recoil.update(dt);
    this.fovPunch.update(dt);
    this.bloom.update(dt, { moving: this.ctrl.moving, running: this.ctrl.running && this.ctrl.moving, airborne: !this.ctrl.onGround });
    this.hud.setSpread(this.bloom.px);
    this.shells.update(dt);
    this.weapon.view.visible = alive;
    const rev = this.updateRevive(me);

    // 위치 보내기 (초당 20번)
    this.sendAcc += dt;
    if (this.sendAcc >= 0.05 && alive) {
      this.sendAcc = 0;
      const r = (v) => Math.round(v * 100) / 100;
      this.session.send({ t: MSG.PSTATE, x: r(this.ctrl.x), y: r(this.ctrl.y), z: r(this.ctrl.z), yaw: r(this.ctrl.yaw) });
    }

    this.view3d.update(dt, this.time, this.camera);
    this.hud.update({ weapon: this.weapon, me, prompt: rev.prompt, center, revive: rev.ring, boss: this.monsters.bossInfo(), stamina: { value: this.ctrl.stamina, exhausted: this.ctrl.exhausted } });
    if (this.active) {
      // 전장 → 깊이 지우고 → 손·총 (낙서·이펙트가 손 위에 덮이지 않게)
      const r = this.renderer;
      r.autoClear = false;
      r.clear();
      this.fx.begin(this.scene, this.camera);
      this.fx.present(); // 후처리(블룸·톤매핑) 합치기 — 잉크 스타일이면 그 안에서 이미 끝났다
      if (this.weapon.view.visible) {
        r.clearDepth();
        this.fx.overlay(this.weapon.vmScene, this.weapon.vmCam); // 손·총은 후처리 밖에서 얹는다
      }
    }
  }

  // 죽었을 때: 살아 있는 팀원 시점으로 관전
  spectate(me) {
    if (me?.st === PSTATE.ESCAPED) return t('player.escapedMe');
    if (me?.st === PSTATE.DEAD && me.resIn >= 0) return t('player.respawnIn', { n: Math.ceil(me.resIn) });
    const alive = this.session.players().filter((p) => p.id !== this.session.me && p.st === PSTATE.ALIVE);
    let msg = t('player.down');
    if (me?.st === PSTATE.DEAD && me.revIn > 0) msg += t('player.downRevIn', { n: Math.ceil(me.revIn) });
    else if (me?.st === PSTATE.DEAD && me.revIn === 0) msg += t('player.downRevNow');
    if (!alive.length) return msg;
    const target = alive[this.spectateIdx % alive.length];
    const p = this.session.playerPos(target.id);
    if (p) {
      const back = 4.5;
      this.camera.position.set(p.x + Math.sin(p.yaw) * back, 3.2, p.z + Math.cos(p.yaw) * back);
      this.camera.rotation.set(-0.35, p.yaw, 0);
    }
    return `${msg}\n${t('player.spectating', { name: this.session.nameOf(target.id) })}`;
  }

  dispose() {
    this._off.forEach((f) => f());
    this.sfx.stopLoop?.('well_erase');
    window.removeEventListener('resize', this.onResize);
    this._offGfx?.();
    window.removeEventListener('mouseup', this._up);
    window.removeEventListener('keydown', this._key);
    this.ctrl.dispose();
    this.shells.dispose();
    this.view3d.dispose();
    this.hud.dispose();
    this.fx.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // dispose 만으로는 GPU 텍스처·버퍼가 GC 될 때까지 남는다 → 판이 끝나면 바로 비운다 (2026-11-29)
    this.root.remove();
  }
}
