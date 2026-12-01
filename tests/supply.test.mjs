import test from 'node:test';
import assert from 'node:assert/strict';
import { SupplySystem } from '../src/server/systems/SupplySystem.js';
import { XpSystem } from '../src/server/systems/XpSystem.js';
import { BALANCE } from '../src/config/balance.js';
import { createMap } from '../src/shared/map/maps.js';
import { PSTATE } from '../src/shared/protocol.js';

// 가짜 경기: 구급 상자·카드·경험치 시스템만 돌린다
function fakeMatch(n = 2) {
  const map = createMap('palace');
  const events = [];
  let id = 1;
  const players = new Map();
  for (let i = 1; i <= n; i++) players.set('p' + i, { id: 'p' + i, state: PSTATE.ALIVE, hp: 50, maxHp: 100, aug: {}, x: map.spawn.x, z: map.spawn.z, xp: 0, level: 0, cardsDue: 0 });
  const m = {
    b: BALANCE, map, time: 0, duration: 600, events,
    players, crates: new Map(), offers: new Map(),
    tagger: { id: 't', aug: {}, monHp: 1 }, monsters: new Map(),
    nextId: () => id++, emit: (t, e) => events.push({ t, ...e }), sendTo: () => {},
  };
  let seed = 7;
  m.supply = new SupplySystem({ rng: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
  return m;
}

test('구급 상자: 정해진 시각에 떨어지고, 먼저 닿은 다친 한 명만 회복 → 바로 사라진다 (팀 공유, 2026-11-30)', () => {
  const m = fakeMatch(2);
  const [a, b] = [...m.players.values()];
  m.time = BALANCE.supply.medkitTimes[0];
  m.supply.update(m);
  const c = [...m.crates.values()][0];
  assert.ok(c && c.kind === 'heal', '구급 상자가 떨어짐');
  assert.ok(m.map.isFloor(c.x, c.z), '상자는 바닥(소품 위 아님)');
  assert.equal(m.offers.size, 0, '상자는 카드를 주지 않는다');
  // HP 가 가득이면 안 먹는다
  Object.assign(a, { x: c.x, z: c.z, hp: 100 });
  m.supply.update(m);
  assert.ok(m.crates.has(c.id));
  // 다친 둘이 같이 닿아도 한 명만
  Object.assign(a, { hp: 40 });
  Object.assign(b, { x: c.x, z: c.z, hp: 40 });
  m.supply.update(m);
  assert.equal(m.crates.size, 0, '먹으면 사라짐');
  assert.equal([a.hp, b.hp].filter((h) => h === 40 + BALANCE.supply.healHp).length, 1, '한 명만 회복');
  // HP 가 소수(근접 피해)여도 회복 알림은 정수 (2026-12-01 사용자)
  m.time = BALANCE.supply.medkitTimes[1] ?? m.time + 1;
  m.supply.update(m);
  const c2 = [...m.crates.values()][0];
  if (c2) {
    const ev = [];
    m.emit = (e, d) => ev.push(d);
    Object.assign(a, { x: c2.x, z: c2.z, hp: 96.37 });
    Object.assign(b, { x: -99, z: -99 });
    m.supply.update(m);
    const take = ev.find((d) => d && d.heal !== undefined);
    assert.ok(take && Number.isInteger(take.heal), `정수 회복 ${take?.heal}`);
    assert.ok(a.hp <= a.maxHp);
  }
});

test('술래 카드: 정해진 시각에 술래에게만 3장', () => {
  const m = fakeMatch(1);
  m.time = BALANCE.supply.times[0];
  m.supply.update(m);
  assert.ok(m.offers.has('tagger:t'));
  assert.ok(!m.offers.has('player:p1'));
});

test('경험치: 최대 HP 10% 이상 넣은 사람끼리 나눠 받고, 레벨업마다 카드 1번 (2026-11-30)', () => {
  const m = fakeMatch(3);
  const xp = new XpSystem();
  const [a, b, c] = [...m.players.values()];
  const mon = { maxHp: 1000 };
  xp.onDamage(mon, 'p1', 600);
  xp.onDamage(mon, 'p2', 350);
  xp.onDamage(mon, 'p3', 50); // 5% → 못 받음
  xp.onKill(m, mon);
  const share = (1000 * BALANCE.xp.perHp) / 2; // 최대 HP × perHp 를 둘이 나눔 (perHp 는 관리자 옵션 값으로 바뀔 수 있다)
  assert.equal(a.xp, share);
  assert.equal(b.xp, share);
  assert.equal(c.xp, 0);
  // 레벨업: 앞 카드를 고르는 중이면 기다렸다가 차례로
  xp.give(m, a, BALANCE.xp.levels[1]);
  assert.equal(a.level, 2);
  assert.equal(a.cardsDue, 2);
  xp.update(m);
  assert.ok(m.offers.has('player:p1'));
  assert.equal(a.cardsDue, 1, '두 번째 카드는 첫 카드를 고른 뒤');
  m.offers.clear();
  xp.update(m);
  assert.equal(a.cardsDue, 0);
  // 최대 레벨 넘게는 안 오른다
  xp.give(m, a, 1e9);
  assert.equal(a.level, BALANCE.xp.levels.length);
  assert.equal(XpSystem.progress(BALANCE, a), 1);
});

// 2026-12-01 사용자: 증강 중첩 안 되게 — 모든 증강 max 1, 가진 증강은 카드에 다시 안 나온다
test('증강: 같은 증강은 한 번만 — 가진 것은 다음 카드에서 빠진다', async () => {
  const { AUGMENTS } = await import('../src/config/augments.js');
  for (const a of [...AUGMENTS.player, ...AUGMENTS.tagger]) assert.equal(BALANCE.aug[a.key].max, 1, a.key);
  const m = fakeMatch(1);
  const p = m.players.get('p1');
  const keys = AUGMENTS.player.map((a) => a.key);
  for (const k of keys.slice(0, -2)) p.aug[k] = 1; // 둘 빼고 다 가짐
  m.supply.offer(m, 'player', 'p1');
  const o = m.offers.get('player:p1');
  assert.deepEqual([...o.cards].sort(), keys.slice(-2).sort(), '안 가진 둘만 나온다');
});
