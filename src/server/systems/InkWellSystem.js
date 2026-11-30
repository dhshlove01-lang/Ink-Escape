import { EV, MSG, PSTATE } from '../../shared/protocol.js';
import { CELL } from '../../shared/map/GameMap.js';
import { maxWells, startWells, regenFactor, isGrown, wellSpotProblem } from '../../shared/inkwell.js';
import { msg as say } from '../../shared/i18n/strings.js';

// 잉크병 (2026-11-30 사용자 기획 — 플레이어가 맵 곳곳을 돌아다닐 이유).
//  - 맵에 다 자란 병이 많을수록 술래 잉크 회복이 빠르다 (regenFactor, InkSystem 이 읽음). 0개여도 기본 회복.
//  - 준비 시간: 술래가 처음 병(최대의 절반)을 공짜로 바로 놓는다. 못 놓은 건 끝날 때 흩어서 자동 배치.
//    준비 중 병은 술래에게만 알리고, 끝날 때 모두에게 목록(WELL_SYNC).
//  - 경기 중: 술래가 잉크(cost)를 써서 그려 놓으면 growSec 동안 자란다. 쿨다운 있음. 지운 자리에 다시 놓기 가능.
//  - 플레이어가 E 길게(MSG.ERASE) — 다 자란 병 eraseSec, 자라는 중 eraseGrowingSec. 움직이거나 맞으면 취소. 같이 지우기 없음.

export class InkWellSystem {
  constructor({ rng = Math.random } = {}) {
    this.rng = rng;
  }

  max(m) {
    return maxWells(m.b, m.map.id);
  }

  grownCount(m) {
    let n = 0;
    for (const w of m.wells.values()) if (isGrown(w, m.time)) n++;
    return n;
  }

  // 술래 잉크 회복 배율 (InkSystem)
  regen(m) {
    return regenFactor(m.b, this.grownCount(m), this.max(m));
  }

  // 술래가 놓기를 요청 (사람 술래는 MSG.WELL, AI 술래는 직접)
  request(m, clientId, { x, z }) {
    const reply = (ok, reason) => m.sendTo(clientId, { t: MSG.WELL_RESULT, ok, reason });
    const t = m.tagger;
    if (clientId !== t.id) return reply(false, say('spawn.taggerOnly'));
    const prep = m.prepLeft > 0;
    if (m.wells.size >= this.max(m)) return reply(false, say('well.full', { n: this.max(m) }));
    if (prep && m.wells.size >= startWells(m.b, m.map.id)) return reply(false, say('well.prepFull', { n: startWells(m.b, m.map.id) }));
    if (!prep && m.time < (t.wellReadyAt || 0)) return reply(false, say('well.cooldown', { n: Math.ceil(t.wellReadyAt - m.time) }));
    const cost = prep ? 0 : m.b.inkwell.cost;
    if (!m.doorOpen && t.ink < cost) return reply(false, say('judge.noInk'));
    const problem = wellSpotProblem({ b: m.b, map: m.map, x: Number(x), z: Number(z), wells: [...m.wells.values()], players: this.playerSpots(m), prep });
    if (problem) return reply(false, say(problem));
    if (!m.doorOpen) t.ink -= cost;
    if (!prep) t.wellReadyAt = m.time + m.b.inkwell.cooldownSec;
    this.add(m, Number(x), Number(z), prep ? 0 : m.time + m.b.inkwell.growSec);
    reply(true);
  }

  playerSpots(m) {
    return [...m.players.values()].map((p) => ({ x: p.x, z: p.z, alive: p.state === PSTATE.ALIVE && !p.afk }));
  }

  add(m, x, z, grownAt) {
    const w = { id: m.nextId(), x, z, grownAt };
    m.wells.set(w.id, w);
    const ev = { id: w.id, x, z, grownAt };
    if (m.prepLeft > 0) m.sendTo(m.tagger.id, { t: 'ev', e: EV.WELL_ADD, ...ev }); // 준비 중엔 술래만 안다
    else m.emit(EV.WELL_ADD, ev);
    return w;
  }

  // 준비 시간 끝: 못 놓은 처음 병을 흩어서 자동 배치 → 모두에게 목록
  finishPrep(m) {
    const want = startWells(m.b, m.map.id);
    let tries = 0;
    while (m.wells.size < want && tries++ < want * 3) {
      const spot = this.autoSpot(m, true);
      if (!spot) break;
      this.add(m, spot.x, spot.z, 0);
    }
    m.emit(EV.WELL_SYNC, { list: [...m.wells.values()], max: this.max(m) });
  }

  // 규칙을 지키면서 이미 놓인 병들과 가장 멀리 떨어진 자리 (AI 술래·자동 배치)
  autoSpot(m, prep) {
    const map = m.map, wells = [...m.wells.values()], players = this.playerSpots(m);
    let best = null, bestD = -1;
    for (let i = 0; i < 80; i++) {
      const room = map.rooms[Math.floor(this.rng() * map.rooms.length)];
      const x = room.x0 + CELL + this.rng() * Math.max(0.1, room.x1 - room.x0 - CELL * 2);
      const z = room.z0 + CELL + this.rng() * Math.max(0.1, room.z1 - room.z0 - CELL * 2);
      if (wellSpotProblem({ b: m.b, map, x, z, wells, players, prep })) continue;
      const d = wells.reduce((a, w) => Math.min(a, Math.hypot(w.x - x, w.z - z)), 1e9);
      if (d > bestD) (bestD = d), (best = { x, z });
    }
    return best;
  }

  // 지우기: 플레이어마다 { id, start, x, z }
  erase(m, p, id) {
    if (!p) return;
    if (!id || m.prepLeft > 0) {
      p.erasing = null;
      return;
    }
    if (p.erasing && p.erasing.id === Number(id)) return;
    p.erasing = { id: Number(id), start: m.time, x: p.x, z: p.z };
  }

  update(m) {
    const ib = m.b.inkwell;
    for (const p of m.players.values()) {
      p.eraseProg = 0;
      const e = p.erasing;
      if (!e) continue;
      const w = m.wells.get(e.id);
      const ok = w && p.state === PSTATE.ALIVE && !p.afk &&
        Math.hypot(p.x - w.x, p.z - w.z) <= ib.eraseRange &&
        Math.hypot(p.x - e.x, p.z - e.z) <= ib.eraseMoveCancel;
      if (!ok) {
        p.erasing = null;
        continue;
      }
      const need = isGrown(w, m.time) ? ib.eraseSec : ib.eraseGrowingSec;
      p.eraseProg = Math.min(1, (m.time - e.start) / need);
      if (p.eraseProg >= 1) {
        m.wells.delete(w.id);
        p.erasing = null;
        p.wellsErased = (p.wellsErased || 0) + 1;
        m.emit(EV.WELL_GONE, { id: w.id, by: p.id });
      }
    }
  }
}
