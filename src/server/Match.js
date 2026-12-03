import { EV, PSTATE, STATUS_BIT } from '../shared/protocol.js';
import { createPlayer, createTagger } from './entities.js';
import { buildResultStats, playerScore } from '../shared/results.js';
import { COMMANDS } from './commands.js';
import { SpawnSystem } from './systems/SpawnSystem.js';
import { NavigationSystem, MonsterSystem, ProjectileSystem, GrenadeSystem, PlayerLifeSystem } from './systems/MonsterSystem.js';
import { ClockSystem, InkSystem, StatusSystem, EscapeSystem, VictorySystem } from './systems/core.js';
import { SupplySystem } from './systems/SupplySystem.js';
import { XpSystem } from './systems/XpSystem.js';
import { InkWellSystem } from './systems/InkWellSystem.js';
import { GateSystem } from './systems/GateSystem.js';
import { AiTagger } from './ai/AiTagger.js';
import { BotPlayers } from './ai/BotPlayers.js';
import { hitsPerSec, monsterDmgMult } from '../shared/augmentMath.js';
import { msg } from '../shared/i18n/strings.js';
import { inkProfileFor } from '../shared/inkProfile.js';

// 경기 한 판. 상태를 들고, 시스템들을 순서대로 돌리고, 명령을 처리기에 넘긴다.
// 방장 PC 에서만 돈다 (방장 권한 구조).

export class Match {
  constructor({ balance, map, judge, paletteLength, roster, solo, settings, rng = Math.random, out, savedDrawings = [] }) {
    this.b = balance;
    this.map = map;
    this.solo = solo;
    this.out = out; // { emit(msg), sendTo(id, msg) }
    this.time = 0;
    this.duration = settings.matchSeconds;
    this.flags = { oneMin: false, revealed: false };
    this.doorIndex = Math.floor(rng() * map.doors.length);
    this.doorOpen = false;
    this.result = null;
    this._id = 1;

    const n = roster.players.length;
    this.players = new Map(roster.players.map((p, i) => [p.id, createPlayer(p, map.spawn, i, balance, n)]));
    this.tagger = createTagger(roster, inkProfileFor(balance, { solo, playerCount: n, mapId: map.id })); // 인원수 × 맵 보정

    this.monsters = new Map();
    this.pending = [];
    this.projectiles = [];
    this.grenades = [];
    this.crates = new Map();  // 구급 상자 id → { x, z, kind, opened:Set }
    this.offers = new Map();  // 'side:id' → { cards, until }  고르는 중인 증강 카드
    this.puddles = [];        // 끈적 잉크 웅덩이 { x, z, r, until, slow }
    this.wells = new Map();   // 잉크병 id → { id, x, z, grownAt } (InkWellSystem)
    // 준비 시간 (2026-11-30 사용자): 술래가 그림을 그리고 처음 잉크병을 놓는 시간. 이 동안 경기 시계(time)는 멈춰 있다. 혼자 테스트는 없음
    this.prepLeft = solo ? 0 : Number(settings.prepSeconds ?? balance.match.prepSec) || 0;

    this.spawner = new SpawnSystem({ judge, paletteLength });
    this.supply = new SupplySystem({ rng });
    this.xp = new XpSystem();
    this.inkwells = new InkWellSystem({ rng });
    this.gates = new GateSystem(map); // 레버 문 (없는 맵은 빈 목록)
    const nav = new NavigationSystem(map);
    this.systems = [
      new ClockSystem(),
      this.supply,
      this.xp,
      this.inkwells,
      new InkSystem(),
      this.spawner,
      nav,
      new MonsterSystem({ nav }),
      new ProjectileSystem(),
      new GrenadeSystem(),
      new StatusSystem(),
      new PlayerLifeSystem(),
      new EscapeSystem(),
      new VictorySystem(),
    ];
    // 술래 자리가 비었으면 AI 술래 (소환 시스템 바로 앞에서 요청 → 같은 틱에 대기열로)
    if (roster.ai) this.systems.splice(this.systems.indexOf(this.spawner), 0, new AiTagger({ balance, level: roster.ai.level, saved: savedDrawings, rng }));
    // 봇 플레이어가 있으면 길찾기 다음, 몬스터 앞에서 움직인다
    if (roster.players.some((p) => p.bot)) this.systems.splice(this.systems.indexOf(nav) + 1, 0, new BotPlayers({ balance, level: roster.botLevel || 'normal', rng }));
    // 준비 시간이 없으면(혼자 테스트·모의전) 처음 잉크병을 첫 틱에 자동 배치
    // (생성자에서 바로 하면 경기 시작 메시지보다 먼저 알려서 화면이 병 목록을 놓친다)
    this.autoWells = this.prepLeft <= 0;
  }

  nextId() {
    return this._id++;
  }

  emit(e, data) {
    this.out.emit({ t: 'ev', e, ...data });
  }

  sendTo(id, msg) {
    this.out.sendTo(id, msg);
  }

  // 몬스터가 노릴 수 있는 플레이어
  targets() {
    const list = [];
    for (const p of this.players.values()) if (p.state === PSTATE.ALIVE && !p.afk) list.push(p);
    return list;
  }

  tick(dt) {
    if (this.result) return;
    if (this.prepLeft > 0) return this.prepTick(dt);
    if (this.autoWells) {
      this.autoWells = false;
      this.inkwells.finishPrep(this);
    }
    this.time += dt;
    for (const p of this.players.values()) {
      const rate = hitsPerSec(this.b, p.aug); // 연사·관통 증강이면 더 많이
      p.hitTokens = Math.min(rate, p.hitTokens + rate * dt);
    }
    for (const s of this.systems) {
      s.update(this, dt);
      if (this.result) return;
    }
  }

  // 준비 시간: 경기 시스템은 멈추고(몬스터·시계·보급 없음) 술래의 잉크병 놓기만 받는다. AI 술래는 자동 배치에 맡긴다.
  //  끝나면 못 놓은 병 자동 배치 → 모두에게 병 목록 → 플레이어는 시작 지점(가운데)으로 모여 시작
  prepTick(dt) {
    this.prepLeft = Math.max(0, this.prepLeft - dt);
    if (this.prepLeft > 0) return;
    this.inkwells.finishPrep(this);
    const n = this.players.size, pos = {};
    [...this.players.values()].forEach((p, i) => {
      const ang = (i / Math.max(1, n)) * Math.PI * 2; // createPlayer 와 같은 둘레 자리
      Object.assign(p, { x: this.map.spawn.x + Math.cos(ang) * 2, z: this.map.spawn.z + Math.sin(ang) * 2, y: 0, erasing: null });
      pos[p.id] = [p.x, p.z];
    });
    this.emit(EV.PREP_END, { pos });
  }

  handle(clientId, msg) {
    const fn = COMMANDS[msg.t];
    if (fn) fn(this, this.players.get(clientId) || null, msg, clientId);
  }

  damagePlayer(p, amount, { onHit, silent } = {}) {
    if (p.state !== PSTATE.ALIVE || p.afk || this.time < p.invulnUntil || amount <= 0) return;
    p.hp -= amount;
    p.erasing = null; // 맞으면 잉크병 지우기 취소
    if (onHit) this.applyOnHit(p, onHit);
    if (!silent) this.emit(EV.PDAMAGE, { id: p.id, amount: Math.round(amount) });
    if (p.hp <= 0 && p.aug.heart && !p.heartUsed) {
      // 두 번째 심장: 한 번 HP keepHp 로 버티고 잠깐 무적 (12-02: 1 → keepHp, 약한 증강 올리기)
      p.heartUsed = true;
      p.hp = Math.max(1, Math.min(p.maxHp, this.b.aug.heart.keepHp));
      p.invulnUntil = this.time + this.b.aug.heart.invulnSec;
      Object.assign(p, { burn: null, poison: null });
      this.emit(EV.HEART, { id: p.id });
      return;
    }
    if (p.hp <= 0) this.killPlayer(p);
  }

  applyOnHit(p, h) {
    if (h.burn) p.burn = { until: this.time + h.burn.sec, dps: h.burn.dps };
    if (h.poison) p.poison = { until: this.time + h.poison.sec, dps: h.poison.dps };
    if (h.slow) p.slow = { until: this.time + h.slow.sec, amount: h.slow.amount };
  }

  killPlayer(p) {
    Object.assign(p, { hp: 0, state: PSTATE.DEAD, burn: null, poison: null, slow: null, reviving: null });
    p.deaths++;
    if (this.players.size === 1) {
      p.lives--;
      p.respawnAt = p.lives > 0 ? this.time + this.b.match.soloRespawnSec : 0;
    } else {
      p.deadAt = this.time;
      p.respawnAt = 0;
    }
    this.emit(EV.PDEATH, { id: p.id, x: p.x, z: p.z });
  }

  damageMonster(mon, amount, by, { grenade = false } = {}) {
    if (!this.monsters.has(mon.id)) return;
    this.xp.onDamage(mon, by, Math.min(amount, mon.hp)); // 경험치 나눠 받기용 기여도
    mon.hp -= amount;
    if (mon.hp > 0) {
      this.emit(EV.MHIT, { id: mon.id });
      return;
    }
    this.monsters.delete(mon.id);
    this.xp.onKill(this, mon);
    const killer = this.players.get(by);
    if (killer) {
      killer.kills++;
      if (mon.stats.kind === 'boss') killer.bossKills++;
      if (grenade) killer.grenadeKills++;
      // 간식 탄: 처치하면 회복
      if (killer.aug.snack && killer.state === PSTATE.ALIVE) killer.hp = Math.min(killer.maxHp, killer.hp + killer.aug.snack * this.b.aug.snack.healOnKill);
    }
    const t = this.tagger;
    // 재활용: 쓴 잉크 일부 돌려받기
    if (t.aug.recycle && mon.cost) t.ink = Math.min(t.max, t.ink + mon.cost * this.b.aug.recycle.refund);
    // 끈적 잉크: 죽은 자리에 웅덩이
    if (t.aug.sticky) {
      const a = this.b.aug.sticky;
      this.puddles.push({ x: mon.x, z: mon.z, r: a.radius, until: this.time + a.sec, slow: a.slow });
      this.emit(EV.PUDDLE, { x: mon.x, z: mon.z, r: a.radius, sec: a.sec });
    }
    this.emit(EV.MDIE, { id: mon.id, by });
  }

  fireProjectile(mon, tgt) {
    const mb = this.b.monster;
    const s = mon.stats;
    const sx = mon.x, sy = mon.y + s.height * 0.6, sz = mon.z;
    const dx = tgt.x - sx, dy = tgt.y + 0.9 - sy, dz = tgt.z - sz;
    const d = Math.hypot(dx, dy, dz) || 1;
    const pr = {
      id: this.nextId(),
      x: sx, y: sy, z: sz,
      vx: (dx / d) * mb.projSpeed, vy: (dy / d) * mb.projSpeed, vz: (dz / d) * mb.projSpeed,
      dmg: mb.projDmg * (s.dps / mb.meleeDps) * monsterDmgMult(this.b, this.tagger.aug),
      onHit: s.onHit,
      ttl: s.ranged / mb.projSpeed + 0.6,
      color: s.attrs[0]?.key || 'black',
    };
    this.projectiles.push(pr);
    this.emit(EV.PROJ, { id: pr.id, x: sx, y: sy, z: sz, vx: pr.vx, vy: pr.vy, vz: pr.vz, ttl: pr.ttl, color: pr.color, boss: s.kind !== 'normal' });
  }

  finish(winner, reason) {
    if (this.result) return;
    const players = [...this.players.values()].map((p) => ({
      id: p.id, name: p.name, animal: p.animal, kills: p.kills, deaths: p.deaths,
      dmg: Math.round(p.dmg), escaped: p.state === PSTATE.ESCAPED,
      alive: p.state === PSTATE.ALIVE || p.state === PSTATE.ESCAPED,
      hp: Math.max(0, Math.round(p.hp)),
      survivedSec: Math.round(p.survivedSec),
      revives: p.revives, grenadeKills: p.grenadeKills, bossKills: p.bossKills,
    }));
    const tagger = { id: this.tagger.id, name: this.tagger.name, animal: this.tagger.animal, spawned: this.tagger.spawned, bosses: this.tagger.bosses };
    const stats = buildResultStats(players, tagger, this.b.score);
    this.result = {
      winner,
      reason,
      time: this.time,
      duration: this.duration,
      players: stats.players,
      tagger: stats.tagger,
      badges: stats.badges,
    };
  }

  leave(id) {
    if (id === this.tagger.id && !this.solo) return this.finish('players', msg('reason.taggerLeft'));
    const p = this.players.get(id);
    if (!p) return;
    p.state = PSTATE.OUT;
    const anyLeft = [...this.players.values()].some((o) => o.state !== PSTATE.OUT);
    if (!anyLeft) this.finish('tagger', msg('reason.playersLeft'));
  }

  snapshot() {
    const t = this.tagger;
    const r1 = (v) => Math.round(v * 10) / 10;
    const r2 = (v) => Math.round(v * 100) / 100;
    const players = [];
    for (const p of this.players.values()) {
      let bits = 0;
      if (p.burn) bits |= STATUS_BIT.BURN;
      if (p.slow) bits |= STATUS_BIT.SLOW;
      if (p.poison) bits |= STATUS_BIT.POISON;
      if (this.time < p.invulnUntil) bits |= STATUS_BIT.INVULN;
      if (p.afk) bits |= STATUS_BIT.AFK;
      const dead = p.state === PSTATE.DEAD;
      players.push({
        id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw),
        hp: Math.max(0, Math.ceil(p.hp)), maxHp: p.maxHp, st: p.state,
        revIn: dead && p.respawnAt === 0 ? r1(Math.max(0, this.b.match.reviveWaitSec - (this.time - p.deadAt))) : -1,
        resIn: dead && p.respawnAt > 0 ? r1(p.respawnAt - this.time) : -1,
        revLeft: p.revivesLeft, lives: p.lives, prog: r2(p.reviveProg), bits, gren: p.grenades,
        lv: p.level, xp: r2(XpSystem.progress(this.b, p)), // 경험치 칸 (지금 레벨 안 진행도 0~1)
        er: r2(p.eraseProg || 0), // 잉크병 지우기 진행도
        // 지금까지 점수 (결과 화면과 같은 계산 — 좌상단 동료 목록, 2026-12-02)
        sc: playerScore({ survivedSec: p.survivedSec, kills: p.kills, bossKills: p.bossKills, revives: p.revives, dmg: p.dmg, escaped: p.state === PSTATE.ESCAPED }, this.b.score),
        slow: p.slow ? r2(p.slow.amount) : 0,
      });
    }
    const monsters = [];
    for (const m of this.monsters.values()) {
      monsters.push([m.id, r2(m.x), r2(m.z), Math.ceil(m.hp), m.maxHp, (m.dashUntil > this.time ? 1 : 0) | (m.attacking ? 2 : 0), r2(m.y || 0)]); // 6 = 발 높이 (나는 몬스터가 높은 곳으로 오름)
    }
    return {
      t: 'snap',
      time: r2(this.time),
      left: r1(Math.max(0, this.duration - this.time)),
      open: this.doorOpen,
      ink: r1(t.ink),
      inkMax: t.max,
      bossIn: r1(Math.max(0, t.bossReadyAt - this.time)),
      prep: r1(this.prepLeft), // 준비 시간 남은 초 (0 = 경기 중)
      wn: this.prepLeft > 0 ? -1 : this.wells.size, // 남은 잉크병 수 (준비 중엔 숨김)
      wellIn: r1(Math.max(0, (t.wellReadyAt || 0) - this.time)), // 술래: 다음 병까지
      p: players,
      m: monsters,
      ...(this.map.gates.length ? { gt: this.gates.snapshot(this) } : {}), // 레버 문 [닫힘, 대기 초]
    };
  }
}
