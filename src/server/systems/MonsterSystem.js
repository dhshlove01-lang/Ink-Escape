import { EV, PSTATE } from '../../shared/protocol.js';
import { CELL, WALL_H } from '../../shared/map/GameMap.js';
import { FlowField } from '../nav/FlowField.js';
import { monsterTop } from '../entities.js';
import { monsterSpeedMult, monsterDmgMult, grenadeMax, grenadeRecharge, reviveHoldSec, reviveHpRatio } from '../../shared/augmentMath.js';

// 몬스터 행동: 가장 가까운(갈 수 있는 길 기준) 살아 있는 플레이어를 쫓는다.
// 근접 공격 · 돌진 · 원거리 발사. 처치되기 전엔 사라지지 않는다.

// 큰 몸(보스·초대형, 반지름 from 이상)은 벽·소품까지 여유가 clear 이상인 칸으로만 다닌다 (2026-12-01 사용자: 초대형이 소품 틈에 낌).
// 길찾기 동작 값이라 여기 둔다. clear 는 보스 최대 반지름 1.6 보다 조금 작게 (부딪힘이 미끄러지며 비켜 준다)
const BIG_BODY = { from: 1.0, clear: 1.5 };

export class NavigationSystem {
  constructor(map) {
    this.map = map;
    this.fields = new Map(); // playerId → FlowField (보통 몸: under 소품도 막힘)
    this.lowFields = new Map(); // playerId → FlowField (키 작은 몸: 탁자·책상 밑도 길) — under 소품이 있는 맵만
    this.bigFields = new Map(); // playerId → FlowField (큰 몸: 좁은 틈은 막힘) — 큰 몬스터가 있을 때만
    this.timer = 0;
  }

  update(m, dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.4;
    const live = new Set();
    let big = false;
    for (const mon of m.monsters.values()) if (mon.stats.radius >= BIG_BODY.from) big = true;
    for (const p of m.targets()) {
      live.add(p.id);
      const cx = Math.floor(p.x / CELL), cy = Math.floor(p.z / CELL);
      let f = this.fields.get(p.id);
      if (!f) this.fields.set(p.id, (f = new FlowField(this.map)));
      f.build(cx, cy);
      if (this.map.underMin > 0) {
        let lf = this.lowFields.get(p.id);
        if (!lf) this.lowFields.set(p.id, (lf = new FlowField(this.map, this.map.underMin)));
        lf.build(cx, cy);
      }
      if (big) {
        let bf = this.bigFields.get(p.id);
        if (!bf) this.bigFields.set(p.id, (bf = new FlowField(this.map, Infinity, BIG_BODY.clear)));
        bf.build(cx, cy);
      }
    }
    for (const id of this.fields.keys()) if (!live.has(id)) (this.fields.delete(id), this.lowFields.delete(id), this.bigFields.delete(id));
  }

  // top = 몸 머리 높이, r = 몸 반지름 (모르면 보통 몸 길)
  field(id, top = Infinity, r = 0) {
    if (r >= BIG_BODY.from) {
      const bf = this.bigFields.get(id);
      if (bf) return bf;
    }
    return (this.map.isLow(top) && this.lowFields.get(id)) || this.fields.get(id);
  }
}

const STUCK = { ratio: 0.25, sec: 0.5, detourSec: 2.5 }; // 몬스터 막힘 → 우회 (길찾기 동작 값이라 여기 둔다)

export class MonsterSystem {
  constructor({ nav }) {
    this.nav = nav;
  }

  update(m, dt) {
    const targets = m.targets();
    const mb = m.b.monster;
    const list = [...m.monsters.values()];
    const spd = monsterSpeedMult(m.b, m.tagger.aug); // 바람 물감
    const dmgK = monsterDmgMult(m.b, m.tagger.aug); // 뾰족한 심

    for (const mon of list) {
      const s = mon.stats;
      mon.attacking = false;

      // 목표 고르기 (0.5초마다)
      if (m.time >= mon.retargetAt || !targets.includes(mon.target)) {
        mon.retargetAt = m.time + 0.5;
        mon.target = this.pickTarget(mon, targets);
      }
      const tgt = mon.target;
      let vx = 0, vz = 0;
      const top = monsterTop(mon); // 머리 높이 — 탁자 밑을 지나갈 수 있나

      if (mon.dashUntil > m.time && mon.dashDir) {
        vx = mon.dashDir.x * s.speed * spd * mb.dashMult;
        vz = mon.dashDir.z * s.speed * spd * mb.dashMult;
      } else if (tgt) {
        const dx = tgt.x - mon.x, dz = tgt.z - mon.z;
        const dist = Math.hypot(dx, dz);
        // 시야는 높이까지 본다: 몬스터 눈(탄이 나가는 높이) → 플레이어 가슴. 케이크 위 사람도 가장자리면 보인다 (2026-11-30)
        const los = m.map.sightLine(mon.x, (mon.y || 0) + s.height * 0.6, mon.z, tgt.x, (tgt.y || 0) + 0.9, tgt.z);

        // 돌진 시작
        if (s.dash && m.time >= mon.dashReadyAt && dist < mb.dashTrigger && dist > s.reach && los) {
          mon.dashUntil = m.time + mb.dashSec;
          mon.dashReadyAt = m.time + mb.dashCd;
          mon.dashDir = { x: dx / dist, z: dz / dist };
          mon.dashHit = false;
        }
        // 원거리 발사
        if (s.ranged && m.time >= mon.rangedReadyAt && dist <= s.ranged && dist > s.reach && los) {
          mon.rangedReadyAt = m.time + mb.rangedCd;
          m.fireProjectile(mon, tgt);
        }
        // 이동: 몸 폭으로 곧장 갈 수 있으면 곧장, 아니면 길 따라 (길찾기 표는 벽·소품 칸을 피해 돌아간다).
        // 2026-11-29: 예전엔 가는 선 하나(시야)로만 봐서 큰 보스가 통·상자·벽 모서리 앞에서 제자리걸음했다.
        //  막혀서 거의 못 움직이면(STUCK) 잠깐(detourSec) 길 따라가기로 돌린다.
        const straight = dist < 1.5 || (m.time >= (mon.detourUntil || 0) && los && m.map.clearPath(mon.x, mon.z, tgt.x, tgt.z, s.radius, top));
        let dir = null;
        if (straight) dir = dist > 0.01 ? { x: dx / dist, z: dz / dist } : null;
        else {
          const mcx = Math.floor(mon.x / CELL), mcy = Math.floor(mon.z / CELL);
          const f = this.nav.field(tgt.id, top, s.radius);
          let step = f && f.next(mcx, mcy);
          // 큰 몸 길표에 길이 없으면(넓은 길로는 못 감) 보통 길표로라도 간다 — 예전처럼
          if (!step && s.radius > 0) step = this.nav.field(tgt.id, top)?.next(mcx, mcy);
          if (step) {
            const sx = (step[0] + 0.5) * CELL - mon.x, sz = (step[1] + 0.5) * CELL - mon.z;
            const sl = Math.hypot(sx, sz) || 1;
            dir = { x: sx / sl, z: sz / sl };
          } else if (dist > 0.01) dir = { x: dx / dist, z: dz / dist }; // 같은 칸·길 없음: 곧장
        }
        const stop = s.ranged && los ? Math.min(s.ranged * 0.6, dist) : 0; // 원거리형은 거리를 둔다
        if (dir && dist > Math.max(s.reach * 0.7, stop)) {
          vx = dir.x * s.speed * spd;
          vz = dir.z * s.speed * spd;
        }
      }

      // 몬스터끼리 겹치지 않게
      for (const o of list) {
        if (o === mon) continue;
        const dx = mon.x - o.x, dz = mon.z - o.z;
        const d = Math.hypot(dx, dz);
        const min = s.radius + o.stats.radius;
        if (d > 0.001 && d < min) {
          vx += (dx / d) * (min - d) * 4;
          vz += (dz / d) * (min - d) * 4;
        }
      }

      // 나는 몬스터는 쫓는 플레이어의 높이만큼 날아오른다 (2026-11-30 사용자: 케이크 위도 날개 몬스터가 닿게).
      //  평소 높이(flyY)를 플레이어 발 높이 위에 그대로 얹고, 천장 아래에서 멈춘다. 오르내리는 속도 = monster.flyClimb
      //  쫓는 사람 가까이 오면 그 머리 높이까지 내려와 덮친다 (flyDive — 높이 떠 있으면 근접이 안 닿음, 2026-12-03)
      if (s.fly) {
        const dive = tgt && Math.hypot(tgt.x - mon.x, tgt.z - mon.z) <= s.reach + m.b.player.radius + mb.flyDiveRange;
        const lift = dive ? Math.min(s.flyY || 0, mb.flyDiveY) : s.flyY || 0;
        const want = Math.min((tgt ? tgt.y || 0 : 0) + lift, WALL_H - mb.ceilGap - s.height);
        const step = mb.flyClimb * dt;
        mon.y = (mon.y || 0) + Math.max(-step, Math.min(step, want - (mon.y || 0)));
      }
      // 발 높이 = mon.y: 걷는 몬스터는 경사(계단)를 오르내리고, 나는 몬스터는 그 높이보다 낮은 소품 위로 지나간다
      const footY = mon.y || 0;
      const pos = m.map.collideCircle(mon.x + vx * dt, mon.z + vz * dt, s.radius, footY, top);
      // 막힘 감지: 가려는 거리의 STUCK.ratio 도 못 갔으면 쌓고, STUCK.sec 넘게 쌓이면 잠깐 길 따라가기
      const want = Math.hypot(vx, vz) * dt;
      if (want > 1e-4 && mon.dashUntil <= m.time) {
        const got = Math.hypot(pos.x - mon.x, pos.z - mon.z);
        mon.stuckT = got < want * STUCK.ratio ? (mon.stuckT || 0) + dt : 0;
        if (mon.stuckT > STUCK.sec) {
          mon.detourUntil = m.time + STUCK.detourSec;
          mon.stuckT = 0;
        }
      }
      mon.x = pos.x;
      mon.z = pos.z;
      if (!s.fly && m.map.ramps.length) mon.y = m.map.rampGroundAt(mon.x, mon.z, footY);

      // 근접 공격: 닿아 있는 모든 플레이어 (높이도 닿아야 — 예전엔 케이크 1층 위 사람을 4m 아래에서 때렸다)
      const monTop = (mon.y || 0) + s.height;
      for (const p of targets) {
        const d = Math.hypot(p.x - mon.x, p.z - mon.z);
        if (d > s.reach + m.b.player.radius) continue;
        const py = p.y || 0;
        if (Math.max(py - monTop, (mon.y || 0) - (py + m.b.player.height)) > mb.meleeReachY) continue;
        mon.attacking = true;
        m.damagePlayer(p, s.dps * dmgK * dt, { onHit: s.onHit, silent: true });
        if (mon.dashUntil > m.time && !mon.dashHit) {
          mon.dashHit = true;
          m.damagePlayer(p, mb.dashBurst * (s.dps / mb.meleeDps) * dmgK, { onHit: s.onHit });
        }
      }
    }
  }

  pickTarget(mon, targets) {
    let best = null, bestD = Infinity;
    const cx = Math.floor(mon.x / CELL), cy = Math.floor(mon.z / CELL);
    for (const p of targets) {
      const f = this.nav.field(p.id, monsterTop(mon), mon.stats.radius);
      let d = f ? f.at(cx, cy) * CELL : -1;
      if (d < 0) d = Math.hypot(p.x - mon.x, p.z - mon.z) + 1000; // 길이 없으면 뒤로
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }
}

export class ProjectileSystem {
  update(m, dt) {
    if (!m.projectiles.length) return;
    const keep = [];
    for (const pr of m.projectiles) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.ttl -= dt;
      let end = pr.ttl <= 0 || pr.y < 0 || m.map.solidAt(pr.x, pr.z);
      if (!end) {
        for (const p of m.targets()) {
          const dy = pr.y - (p.y + 0.8);
          if (Math.hypot(p.x - pr.x, p.z - pr.z) < 0.7 && Math.abs(dy) < 1.1) {
            m.damagePlayer(p, pr.dmg, { onHit: pr.onHit });
            end = true;
            break;
          }
        }
      }
      if (end) m.emit(EV.PROJ_END, { id: pr.id });
      else keep.push(pr);
    }
    m.projectiles = keep;
  }
}

export class GrenadeSystem {
  update(m) {
    if (!m.grenades.length) return;
    const g = m.b.grenade;
    const due = m.grenades.filter((x) => x.at <= m.time);
    if (!due.length) return;
    m.grenades = m.grenades.filter((x) => x.at > m.time);
    for (const gr of due) {
      m.emit(EV.GREN_BOOM, { x: gr.x, z: gr.z, r: g.radius });
      for (const mon of [...m.monsters.values()]) {
        if (Math.hypot(mon.x - gr.x, mon.z - gr.z) > g.radius + mon.stats.radius) continue;
        const k = mon.stats.kind;
        const pct = k === 'normal' ? g.normalPct : k === 'boss' ? g.bossPct : g.giantPct;
        m.damageMonster(mon, mon.maxHp * pct, gr.by, { grenade: true });
      }
    }
  }
}

export class PlayerLifeSystem {
  update(m, dt = 0) {
    const b = m.b;
    for (const p of m.players.values()) {
      p.reviveProg = 0;
      if (p.state === PSTATE.ALIVE) p.survivedSec += dt; // 결과 화면 생존 시간 점수
    }

    for (const p of m.players.values()) {
      // 2인전 목숨: 3초 뒤 안전한 곳에서 다시 시작
      if (p.state === PSTATE.DEAD && p.respawnAt > 0 && m.time >= p.respawnAt) {
        const spot = this.safeSpot(m);
        Object.assign(p, { state: PSTATE.ALIVE, respawnAt: 0, hp: p.maxHp, x: spot.x, z: spot.z, y: 0 });
        p.invulnUntil = m.time + b.match.reviveInvulnSec;
        m.emit(EV.PRESPAWN, { id: p.id, x: spot.x, z: spot.z });
      }
      // 지우개 수류탄 충전
      if (p.grenades < grenadeMax(b, p.aug) && m.time >= p.grenadeAt) {
        p.grenades++;
        p.grenadeAt = m.time + grenadeRecharge(b, p.aug);
      }
      // 부활 시키는 중
      const r = p.reviving;
      if (!r) continue;
      const t = m.players.get(r.target);
      const ok =
        p.state === PSTATE.ALIVE &&
        t && t.state === PSTATE.DEAD && t.respawnAt === 0 && t.lives > 0 &&
        m.time - t.deadAt >= b.match.reviveWaitSec &&
        p.revivesLeft > 0 &&
        Math.hypot(p.x - t.x, p.z - t.z) <= b.match.reviveRange &&
        Math.hypot(p.x - r.x, p.z - r.z) <= b.match.reviveMoveCancel;
      if (!ok) {
        p.reviving = null;
        continue;
      }
      const prog = (m.time - r.start) / reviveHoldSec(b, p.aug); // 구조대면 빨리
      t.reviveProg = Math.min(1, prog);
      if (prog >= 1) {
        Object.assign(t, { state: PSTATE.ALIVE, hp: Math.round(t.maxHp * reviveHpRatio(b, p.aug)), deadAt: 0 });
        t.invulnUntil = m.time + b.match.reviveInvulnSec;
        p.revivesLeft--;
        p.revives++;
        p.reviving = null;
        m.emit(EV.PREVIVE, { id: t.id, by: p.id, x: t.x, z: t.z });
      }
    }
  }

  safeSpot(m) {
    let best = m.map.roomCenters[0], bestScore = -1;
    for (const c of m.map.roomCenters) {
      let near = Infinity;
      for (const mon of m.monsters.values()) near = Math.min(near, Math.hypot(mon.x - c.x, mon.z - c.z));
      if (near > bestScore) {
        bestScore = near;
        best = c;
      }
    }
    return best;
  }
}
