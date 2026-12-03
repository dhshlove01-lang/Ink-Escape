import { EV, MSG, PSTATE } from '../../shared/protocol.js';
import { AUGMENTS } from '../../config/augments.js';
import { CELL } from '../../shared/map/GameMap.js';

// 구급 상자 + 증강 카드 (2026-11-30 사용자 개편)
//  - 구급 상자: balance.supply.medkitTimes 에 맵에 떨어진다. 팀 공유 — 먼저 닿은 한 명만 HP 회복(healHp), 그 즉시 사라진다.
//    HP 가 가득인 사람은 안 먹는다(지나가다 낭비하지 않게). 새 상자가 떨어지면 남아 있던 상자는 치운다.
//  - 증강 카드: 플레이어는 레벨업할 때(XpSystem 이 offer 를 부름), 술래는 balance.supply.times 에 자동으로 3장.
// 카드는 pickSec 안에 고르고(MSG.AUG_PICK), 안 고르면 무작위. 고른 증강은 그 판 끝까지 유지.
// 효과 대부분은 해당 시스템이 shared/augmentMath 로 읽고, 얻는 순간 한 번 적용할 것만 여기서(applyNow).

export class SupplySystem {
  constructor({ rng = Math.random } = {}) {
    this.rng = rng;
    this.nextCards = 0; // 다음 술래 카드 번호
    this.nextKit = 0;   // 다음 구급 상자 번호
  }

  update(m) {
    const sp = m.b.supply;
    if (this.nextCards < sp.times.length && m.time >= sp.times[this.nextCards] && m.time < m.duration) {
      this.nextCards++;
      this.offer(m, 'tagger', m.tagger.id);
    }
    const kits = sp.medkitTimes || [];
    if (this.nextKit < kits.length && m.time >= kits[this.nextKit] && m.time < m.duration) {
      this.nextKit++;
      this.drop(m);
    }
    // 구급 상자 줍기: 가까운 사람 중 다친 사람 한 명
    for (const c of [...m.crates.values()]) {
      for (const p of m.players.values()) {
        if (p.state !== PSTATE.ALIVE || p.afk || p.hp >= p.maxHp) continue;
        if (Math.hypot(p.x - c.x, p.z - c.z) > sp.pickupRadius) continue;
        // 회복량은 정수로 (2026-12-01 사용자: "+23.7 처럼 소수로 회복됐다고 나옴" — HP 는 근접 피해로 소수가 된다)
        const heal = Math.min(Math.round(sp.healHp), Math.ceil(p.maxHp - p.hp));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        c.opened.add(p.id);
        m.emit(EV.SUPPLY_TAKE, { id: c.id, by: p.id, heal });
        m.crates.delete(c.id);
        m.emit(EV.SUPPLY_GONE, { id: c.id });
        break;
      }
    }
    // 시간이 지난 카드는 무작위로
    for (const [k, o] of m.offers) {
      if (m.time >= o.until) this.choose(m, o.side, o.id, o.cards[Math.floor(this.rng() * o.cards.length)], k);
    }
  }

  // 구급 상자 떨어뜨리기: 이전 상자는 치우고, 플레이어·문에서 떨어진 바닥에
  drop(m) {
    for (const c of m.crates.values()) m.emit(EV.SUPPLY_GONE, { id: c.id });
    m.crates.clear();
    const spot = this.pickSpot(m);
    if (!spot) return;
    const c = { id: m.nextId(), x: spot.x, z: spot.z, kind: 'heal', opened: new Set() };
    m.crates.set(c.id, c);
    m.emit(EV.SUPPLY, { id: c.id, x: c.x, z: c.z, kind: c.kind });
  }

  pickSpot(m) {
    const sp = m.b.supply;
    const map = m.map;
    const alive = [...m.players.values()].filter((p) => p.state === PSTATE.ALIVE);
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 60; i++) {
      const room = map.rooms[Math.floor(this.rng() * map.rooms.length)];
      const x = room.x0 + CELL + this.rng() * (room.x1 - room.x0 - CELL * 2);
      const z = room.z0 + CELL + this.rng() * (room.z1 - room.z0 - CELL * 2);
      if (!map.isFloor(x, z) || map.solidAt(x + 0.8, z) || map.solidAt(x - 0.8, z) || map.solidAt(x, z + 0.8) || map.solidAt(x, z - 0.8)) continue;
      const near = alive.reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), Infinity);
      const door = map.doors.reduce((d, dr) => Math.min(d, Math.hypot(dr.center.x - x, dr.center.z - z)), Infinity);
      if (door < sp.dropMinDoorDist) continue;
      // 너무 가깝지 않으면서(목표가 되게) 너무 멀지도 않게
      const score = near >= sp.dropMinPlayerDist ? 100 - Math.abs(near - sp.dropMinPlayerDist * 1.6) : near - 1000;
      if (score > bestScore) {
        bestScore = score;
        best = { x, z };
      }
    }
    return best;
  }

  owner(m, side, id) {
    return side === 'tagger' ? m.tagger : m.players.get(id);
  }

  // 그 쪽(side) 증강 중 아직 최대가 아닌 것에서 무작위 n 장
  offer(m, side, id) {
    const who = this.owner(m, side, id);
    if (!who) return;
    const pool = AUGMENTS[side].map((a) => a.key).filter((k) => (who.aug[k] || 0) < m.b.aug[k].max);
    const cards = [];
    while (pool.length && cards.length < m.b.supply.offer) cards.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    if (!cards.length) return;
    const k = key(side, id);
    m.offers.set(k, { side, id, cards, until: m.time + m.b.supply.pickSec });
    m.sendTo(id, { t: MSG.OFFER, side, cards, sec: m.b.supply.pickSec });
  }

  pick(m, clientId, msg) {
    const side = msg.side === 'tagger' ? 'tagger' : 'player';
    const k = key(side, clientId);
    const o = m.offers.get(k);
    if (!o || !o.cards.includes(msg.key)) return;
    this.choose(m, side, clientId, msg.key, k);
  }

  choose(m, side, id, augKey, k) {
    m.offers.delete(k);
    const who = this.owner(m, side, id);
    if (!who) return;
    who.aug[augKey] = (who.aug[augKey] || 0) + 1;
    applyNow(m, side, who, augKey);
    m.emit(EV.AUG, { id: side === 'tagger' ? m.tagger.id : id, side, key: augKey, n: who.aug[augKey] });
  }
}

const key = (side, id) => `${side}:${id}`;

// 얻는 순간 한 번 바뀌는 것 (나머지는 각 시스템이 augmentMath 로 계산)
function applyNow(m, side, who, k) {
  const a = m.b.aug[k];
  if (side === 'player') {
    if (k === 'tummy') {
      who.maxHp += a.maxHp;
      if (who.state === PSTATE.ALIVE) who.hp = Math.min(who.maxHp, who.hp + a.maxHp);
    }
    if (k === 'rescue') who.revivesLeft += a.revives;
    if (k === 'eraserPro') who.grenades += a.grenadeMax; // 늘어난 칸은 바로 채움 (12-02 약한 증강 올리기)
    return;
  }
  if (k === 'pencil') {
    who.max += a.ink;
    who.ink += a.ink;
  }
  if (k === 'sharpener') who.regen *= 1 + a.regen;
  if (k === 'thick') {
    // 이미 나와 있는 몬스터도 단단하게 (비율 유지)
    for (const mon of m.monsters.values()) {
      mon.maxHp = Math.round(mon.maxHp * (1 + a.hp));
      mon.hp = Math.round(mon.hp * (1 + a.hp));
    }
  }
}
