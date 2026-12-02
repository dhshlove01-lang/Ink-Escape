import { MSG, PSTATE } from '../../shared/protocol.js';
import { CELL } from '../../shared/map/GameMap.js';
import { FlowField } from '../nav/FlowField.js';
import { COMMANDS } from '../commands.js';
import { fireRate, reloadSec, pierceTargets } from '../../shared/augmentMath.js';

// 봇 플레이어 (2026-11-29 사용자: 방장이 0~3명, 사람처럼 다, 실력은 AI 난이도 하나로).
// 경기 시스템 하나가 모든 봇을 움직인다. 움직임은 여기서 계산하고(사람은 클라이언트가 계산),
// 쏘기·명중·수류탄·부활은 사람과 같은 명령 처리기(COMMANDS)를 부른다 → 연사 한도·증강·부활 규칙이 사람과 똑같다.
// 할 일 고르기 (위에서부터): 문이 열렸으면 탈출 → 쓰러진 팀원 살리기 → 가까운 보급 상자 → 몬스터와 싸우기(쏘며 거리 두기) → 팀 따라다니기.
// 실력 수치는 balance.ai.bot[난이도] (명중률·반응·사거리·수류탄 기준).

const GOAL_REBUILD = 0.5; // 목표까지 길찾기 표를 다시 만드는 간격(초)

export class BotPlayers {
  constructor({ balance, level = 'normal', rng = Math.random }) {
    this.b = balance;
    this.S = balance.ai.bot[level] || balance.ai.bot.normal;
    this.rng = rng;
    this.brain = new Map(); // 봇 id → { field, goalKey, goalAt, aim:{id, since}, shotAcc, ammo, reloadUntil, runLeft }
  }

  update(m, dt) {
    for (const p of m.players.values()) {
      if (!p.bot || p.state !== PSTATE.ALIVE) continue;
      let br = this.brain.get(p.id);
      if (!br) this.brain.set(p.id, (br = { field: new FlowField(m.map, this.b.player.height), goalKey: '', goalAt: -1, aim: null, shotAcc: 0, ammo: this.b.gun.mag, reloadUntil: 0, runLeft: this.b.player.stamina.sec }));
      this.think(m, p, br, dt);
    }
  }

  think(m, p, br, dt) {
    const S = this.S;
    const foe = this.nearestFoe(m, p, S.range);
    let goal = null; // { x, z, key, near } — 걸어갈 곳
    let flee = null; // 몬스터에게서 멀어질 방향
    let stay = false;

    if (m.doorOpen) {
      // 열린 문으로 뛰어가 빠져나간다
      const d = m.map.doors[m.doorIndex];
      const inX = d.center.x - d.dir.x * CELL * 1.5, inZ = d.center.z - d.dir.z * CELL * 1.5;
      if (Math.hypot(p.x - inX, p.z - inZ) < 2.5) goal = { x: d.center.x + d.dir.x * 3, z: d.center.z + d.dir.z * 3, key: 'out', direct: true };
      else goal = { x: inX, z: inZ, key: 'door' };
    }
    const danger = foe && foe.d < foe.mon.stats.reach + S.keepDist;
    if (!goal && !danger) {
      const body = this.reviveTarget(m, p);
      if (body) {
        if (Math.hypot(p.x - body.x, p.z - body.z) <= this.b.match.reviveRange - 0.4) {
          stay = true;
          if (!p.reviving || p.reviving.target !== body.id) COMMANDS[MSG.REVIVE](m, p, { target: body.id });
        } else goal = { x: body.x, z: body.z, key: 'rev:' + body.id };
      }
    }
    if (!stay && p.reviving) COMMANDS[MSG.REVIVE](m, p, { target: null });
    if (!goal && !stay && !danger) {
      const crate = this.crateFor(m, p);
      if (crate) goal = { x: crate.x, z: crate.z, key: 'crate:' + crate.id };
    }
    // 잉크병 지우기 (2026-11-30): 알아챈(botSeek 안) 가장 가까운 병으로 가서 E 길게. 위험하면 그만
    let erasing = null;
    if (!goal && !stay && !danger && !(m.prepLeft > 0)) {
      const w = this.wellFor(m, p);
      if (w) {
        if (Math.hypot(p.x - w.x, p.z - w.z) <= this.b.inkwell.eraseRange - 0.4) {
          stay = true;
          erasing = w.id;
        } else goal = { x: w.x, z: w.z, key: 'well:' + w.id };
      }
    }
    if ((p.erasing?.id ?? null) !== erasing) COMMANDS[MSG.ERASE](m, p, { id: erasing });
    let strafe = null;
    if (foe) {
      this.fight(m, p, br, foe, dt);
      const ax = (p.x - foe.mon.x) / (foe.d || 1), az = (p.z - foe.mon.z) / (foe.d || 1);
      if (danger) flee = { x: ax, z: az };
      else {
        // 싸우는 동안 좌우로 (몬스터 탄은 쏜 순간 자리로 곧장 날아온다 — 사람처럼 옆으로 움직여 피한다)
        if (m.time >= (br.strafeUntil || 0)) {
          br.strafeUntil = m.time + 0.7 + this.rng() * 0.9;
          br.strafeSide = this.rng() < this.S.strafe ? (this.rng() < 0.5 ? -1 : 1) : 0;
        }
        if (br.strafeSide) strafe = { x: -az * br.strafeSide, z: ax * br.strafeSide };
      }
    } else br.aim = null;
    if (!goal && !flee && !stay) goal = this.followTeam(m, p);

    // 움직이기
    let dir = null;
    if (stay) dir = null;
    else if (flee) dir = this.fleeDir(m, p, flee);
    else if (goal) dir = this.pathDir(m, p, br, goal);
    else if (strafe) {
      dir = this.fleeDir(m, p, strafe);
      if (!dir) br.strafeSide = -br.strafeSide; // 벽이면 반대로
    }
    const running = !!(flee || m.doorOpen) && br.runLeft > 0;
    const st = this.b.player.stamina;
    br.runLeft = running ? br.runLeft - dt : Math.min(st.sec, br.runLeft + (dt * st.sec) / st.refillSec);
    if (dir) {
      const slow = p.slow && m.time < p.slow.until ? 1 - p.slow.amount : 1;
      const v = (running ? this.b.player.run : this.b.player.walk) * slow * dt;
      const pos = m.map.collideCircle(p.x + dir.x * v, p.z + dir.z * v, this.b.player.radius, p.y || 0, (p.y || 0) + this.b.player.height);
      p.x = pos.x;
      p.z = pos.z;
      p.y = m.map.rampGroundAt(p.x, p.z, p.y || 0); // 경사(계단)를 걸어 오르내림 (2026-11-30)
      if (!foe) p.yaw = Math.atan2(-dir.x, -dir.z); // 싸우지 않을 땐 가는 쪽을 본다
    }
  }

  // 보이는 가장 가까운 몬스터 (사거리 안)
  nearestFoe(m, p, range) {
    let best = null;
    for (const mon of m.monsters.values()) {
      const d = Math.hypot(mon.x - p.x, mon.z - p.z);
      if (d > range || (best && d >= best.d)) continue;
      if (!m.map.lineOfSight(p.x, p.z, mon.x, mon.z)) continue;
      best = { mon, d };
    }
    return best;
  }

  // 쏘기: 조준(반응 시간) → 연사(탄창·재장전) → 맞을지 굴려 HIT. 뭉친 몬스터·보스엔 지우개 수류탄
  fight(m, p, br, foe, dt) {
    const S = this.S, g = this.b.gun;
    const mon = foe.mon;
    p.yaw = Math.atan2(-(mon.x - p.x), -(mon.z - p.z));
    if (!br.aim || br.aim.id !== mon.id) br.aim = { id: mon.id, since: m.time };
    if (m.time - br.aim.since < S.reaction) return;
    if (p.grenades > 0 && foe.d <= this.b.grenade.throwRange) {
      const around = [...m.monsters.values()].filter((o) => Math.hypot(o.x - mon.x, o.z - mon.z) <= this.b.grenade.radius).length;
      if (around >= S.grenadeMin || (mon.stats.kind !== 'normal' && foe.d < 12)) COMMANDS[MSG.GRENADE](m, p, { x: mon.x, z: mon.z });
    }
    if (m.time < br.reloadUntil) return;
    br.shotAcc += dt * fireRate(this.b, p.aug); // 연사 증강(paws)도 받는다 (2026-12-02: 전엔 총 기본값만 써서 증강 모의전에서 효과 0)
    while (br.shotAcc >= 1) {
      br.shotAcc -= 1;
      if (br.ammo <= 0) {
        br.ammo = g.mag;
        br.reloadUntil = m.time + reloadSec(this.b, p.aug);
        br.shotAcc = 0;
        return;
      }
      br.ammo--;
      const near = Math.max(0.5, Math.min(1, 1 - (foe.d - 8) / 60)); // 멀수록 덜 맞는다
      const hit = this.rng() < S.hit * near;
      const h = mon.y + Math.min(2, mon.stats.height / 2);
      const miss = hit ? 0 : 0.6 + this.rng() * 0.8;
      const ang = this.rng() * Math.PI * 2;
      COMMANDS[MSG.SHOT](m, p, { a: [p.x, 1.25, p.z], b: [mon.x + Math.cos(ang) * miss, h + Math.sin(ang) * miss * 0.5, mon.z] });
      if (hit) {
        COMMANDS[MSG.HIT](m, p, { id: mon.id });
        // 관통 탄(pierce): 같은 줄 뒤(옆으로 1m+몸 반지름 안, 사거리 안) 몬스터를 가까운 순서로 (맞히는 수 - 1)마리 더
        const extra = pierceTargets(this.b, p.aug) - 1;
        if (extra > 0) {
          const ux = (mon.x - p.x) / foe.d, uz = (mon.z - p.z) / foe.d;
          const behind = [];
          for (const o of m.monsters.values()) {
            if (o === mon) continue;
            const t = (o.x - p.x) * ux + (o.z - p.z) * uz;
            if (t <= foe.d || t > g.range) continue;
            if (Math.abs((o.x - p.x) * uz - (o.z - p.z) * ux) > 1 + (o.stats.radius || 0)) continue;
            behind.push({ o, t });
          }
          behind.sort((x, y) => x.t - y.t).slice(0, extra).forEach(({ o }) => m.monsters.has(o.id) && COMMANDS[MSG.HIT](m, p, { id: o.id }));
        }
      }
      if (!m.monsters.has(mon.id)) return;
    }
  }

  // 살릴 수 있는 팀원 (부활 대기 시간이 지났고, 내 부활 횟수가 남았고, 근처가 안전할 때)
  reviveTarget(m, p) {
    if (p.revivesLeft <= 0) return null;
    let best = null, bestD = Infinity;
    for (const t of m.players.values()) {
      if (t === p || t.state !== PSTATE.DEAD || t.respawnAt > 0 || t.lives <= 0) continue;
      if (m.time - t.deadAt < this.b.match.reviveWaitSec) continue;
      if ([...m.monsters.values()].some((mon) => Math.hypot(mon.x - t.x, mon.z - t.z) < this.S.safeDist)) continue;
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d < bestD) (bestD = d), (best = t);
    }
    return best;
  }

  // 알아챈 잉크병: botSeek 거리 안에서 가장 가까운 것 (사람도 오로라를 보고 찾아다닌다고 보고, 근처 몬스터가 있으면 미룸)
  wellFor(m, p) {
    let best = null, bestD = this.b.inkwell.botSeek;
    for (const w of m.wells.values()) {
      const d = Math.hypot(w.x - p.x, w.z - p.z);
      if (d >= bestD) continue;
      if ([...m.monsters.values()].some((mon) => Math.hypot(mon.x - w.x, mon.z - w.z) < this.S.safeDist)) continue;
      (bestD = d), (best = w);
    }
    return best;
  }

  // 구급 상자 (2026-11-30: 팀 공유 한 개 — 내 HP 가 healAt 비율 아래일 때만, 상자 근처가 안전할 때)
  crateFor(m, p) {
    if (p.hp >= p.maxHp * (this.S.healAt ?? 0.7)) return null;
    let best = null, bestD = Infinity;
    for (const c of m.crates.values()) {
      if ([...m.monsters.values()].some((mon) => Math.hypot(mon.x - c.x, mon.z - c.z) < this.S.safeDist)) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bestD) (bestD = d), (best = c);
    }
    return best;
  }

  // 할 일이 없으면 가장 가까운 사람(없으면 다른 봇) 근처로 — 너무 붙지 않게
  followTeam(m, p) {
    let best = null, bestD = Infinity;
    for (const o of m.players.values()) {
      if (o === p || o.state !== PSTATE.ALIVE) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z) - (o.bot ? 0 : 1000); // 사람을 먼저
      if (d < bestD) (bestD = d), (best = o);
    }
    if (!best || Math.hypot(best.x - p.x, best.z - p.z) < this.S.followDist) return null;
    return { x: best.x, z: best.z, key: 'follow:' + best.id };
  }

  // 목표까지: 몸 폭으로 곧장 갈 수 있으면 곧장, 아니면 목표 칸 길찾기 표를 따라간다
  pathDir(m, p, br, goal) {
    const dx = goal.x - p.x, dz = goal.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.3) return null;
    if (goal.direct || m.map.clearPath(p.x, p.z, goal.x, goal.z, this.b.player.radius, (p.y || 0) + this.b.player.height)) return { x: dx / d, z: dz / d };
    const gx = Math.floor(goal.x / CELL), gz = Math.floor(goal.z / CELL);
    const key = goal.key + ':' + gx + ',' + gz;
    if (br.goalKey !== key || m.time - br.goalAt > GOAL_REBUILD) {
      br.field.build(gx, gz);
      br.goalKey = key;
      br.goalAt = m.time;
    }
    const step = br.field.next(Math.floor(p.x / CELL), Math.floor(p.z / CELL));
    if (!step) return { x: dx / d, z: dz / d };
    const sx = (step[0] + 0.5) * CELL - p.x, sz = (step[1] + 0.5) * CELL - p.z;
    const sl = Math.hypot(sx, sz) || 1;
    return { x: sx / sl, z: sz / sl };
  }

  // 도망: 몬스터 반대쪽으로. 벽이면 옆으로 비켜 본다
  fleeDir(m, p, away) {
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
      const c = Math.cos(turn), s = Math.sin(turn);
      const x = away.x * c - away.z * s, z = away.x * s + away.z * c;
      if (m.map.isFloor(p.x + x * 1.5, p.z + z * 1.5)) return { x, z };
    }
    return null;
  }
}

export const BOT_ID = (n) => 'bot' + n;
