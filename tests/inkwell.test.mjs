import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/server/Match.js';
import { createMap } from '../src/shared/map/maps.js';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { PSTATE } from '../src/shared/protocol.js';
import { maxWells, startWells, regenFactor, wellInSight } from '../src/shared/inkwell.js';

// 잉크병 + 술래 준비 시간 (2026-11-30 사용자 기획)

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const IB = BALANCE.inkwell;

function match({ prep = 60, mapId = 'palace' } = {}) {
  let seed = 5;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sent = [], ev = [];
  const m = new Match({
    balance: BALANCE, map: createMap(mapId), judge, paletteLength: PALETTE.length,
    roster: { taggerId: 't', taggerName: 'T', players: [{ id: 'p1', name: 'A', animal: 'shiba' }, { id: 'p2', name: 'B', animal: 'bear' }] },
    solo: false, settings: { matchSeconds: 600, prepSeconds: prep }, rng,
    out: { emit: (e) => ev.push(e), sendTo: (id, msg) => sent.push({ id, msg }) },
  });
  return { m, sent, ev };
}

// 규칙을 지키는 자리 하나 (자동 배치 함수로)
const spot = (m, prep) => m.inkwells.autoSpot(m, prep);

test('준비 시간: 시계가 멈추고, 술래 병은 술래에게만 알리고, 소환은 거절 — 끝나면 못 놓은 병 자동 배치 + 가운데로 모임', () => {
  const { m, sent, ev } = match({ prep: 60 });
  const [p1] = [...m.players.values()];
  Object.assign(p1, { x: p1.x + 20 }); // 준비 중 돌아다님
  const s = spot(m, true);
  m.handle('t', { t: 'well', x: s.x, z: s.z });
  assert.equal(m.wells.size, 1);
  assert.ok(sent.some((x) => x.id === 't' && x.msg.e === 'welladd'), '술래에게만');
  assert.ok(!ev.some((e) => e.e === 'welladd'), '모두에게는 안 알림');
  m.handle('t', { t: 'spawn', strokes: [{ c: 2, w: 14, p: [0, 0, 100, 100] }], x: s.x, z: s.z });
  assert.ok(sent.some((x) => x.msg.t === 'spres' && !x.msg.ok), '준비 중 소환 거절');
  for (let i = 0; i < 30 * 30; i++) m.tick(1 / 30);
  assert.equal(m.time, 0, '준비 중엔 경기 시계가 안 감');
  for (let i = 0; i < 30 * 31; i++) m.tick(1 / 30);
  assert.equal(m.prepLeft, 0);
  assert.equal(m.wells.size, startWells(BALANCE, 'palace'), '나머지는 자동 배치');
  assert.ok(ev.some((e) => e.e === 'wellsync'), '끝나면 모두에게 목록');
  assert.ok(ev.some((e) => e.e === 'prepend'));
  assert.ok(Math.hypot(p1.x - m.map.spawn.x, p1.z - m.map.spawn.z) < 3, '가운데로 모임');
  // 자동 배치도 규칙을 지킨다 (병끼리·시작 지점 거리)
  const ws = [...m.wells.values()];
  for (const a of ws) {
    assert.ok(Math.hypot(a.x - m.map.spawn.x, a.z - m.map.spawn.z) >= IB.minSpawnDist);
    for (const b of ws) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= IB.minWellDist);
  }
});

test('경기 중 병: 잉크 비용·자라는 시간·쿨다운, 최대 개수', () => {
  const { m } = match({ prep: 0 });
  m.tick(1 / 30);
  assert.equal(m.wells.size, startWells(BALANCE, 'palace'), '준비 시간이 없으면 처음 병 첫 틱에 자동');
  for (const p of m.players.values()) p.state = PSTATE.DEAD; // 플레이어 규칙(근처·시야) 빼고 보기
  const t = m.tagger;
  const ink = t.ink;
  const s = spot(m, false);
  m.handle('t', { t: 'well', x: s.x, z: s.z });
  const w = [...m.wells.values()].pop();
  assert.equal(t.ink, ink - IB.cost);
  assert.ok(w.grownAt > m.time, '자라는 중');
  const s2 = spot(m, false);
  m.handle('t', { t: 'well', x: s2.x, z: s2.z });
  assert.equal(m.wells.size, startWells(BALANCE, 'palace') + 1, '쿨다운 동안 못 놓음');
  m.time += IB.cooldownSec;
  while (m.wells.size < maxWells(BALANCE, 'palace')) {
    const sp = spot(m, false);
    if (!sp) break;
    t.ink = 999;
    m.handle('t', { t: 'well', x: sp.x, z: sp.z });
    m.time += IB.cooldownSec;
  }
  const n = m.wells.size;
  const sp = spot(m, false);
  if (sp) m.handle('t', { t: 'well', x: sp.x, z: sp.z });
  assert.equal(m.wells.size, n, '최대를 넘지 않음');
});

test('지우기: 다 자란 병 2초 · 자라는 병 1초, 맞거나 움직이면 취소, 지우면 회복이 느려짐', () => {
  const { m, ev } = match({ prep: 0 });
  m.tick(1 / 30);
  const p = [...m.players.values()][0];
  const grown = [...m.wells.values()][0];
  const before = m.inkwells.regen(m);
  Object.assign(p, { x: grown.x + 0.5, z: grown.z });
  m.handle('p1', { t: 'erase', id: grown.id });
  for (let i = 0; i < 30; i++) m.inkwells.update(m), (m.time += 1 / 30);
  assert.ok(m.wells.has(grown.id), '1초로는 안 지워짐');
  m.damagePlayer(p, 1);
  assert.equal(p.erasing, null, '맞으면 취소');
  m.handle('p1', { t: 'erase', id: grown.id });
  for (let i = 0; i < 65; i++) m.inkwells.update(m), (m.time += 1 / 30);
  assert.ok(!m.wells.has(grown.id), '2초면 지워짐');
  assert.ok(ev.some((e) => e.e === 'wellgone' && e.by === 'p1'));
  assert.ok(m.inkwells.regen(m) < before, '회복 느려짐');
  // 움직이면 취소
  const other = [...m.wells.values()][0];
  Object.assign(p, { x: other.x + 0.5, z: other.z });
  m.handle('p1', { t: 'erase', id: other.id });
  m.inkwells.update(m);
  p.x += 1;
  m.inkwells.update(m);
  assert.equal(p.erasing, null, '움직이면 취소');
});

test('회복 배율: 0개여도 기본, 최대면 1', () => {
  assert.equal(regenFactor(BALANCE, 0, 'palace'), IB.baseRegen);
  assert.ok(Math.abs(regenFactor(BALANCE, 6, 'palace') - 1) < 0.01, '궁전 6개 다 자라면 원래 회복값쯤'); // 1개당 0.067 (12-01 사용자 값)
  assert.ok(regenFactor(BALANCE, 3, 'palace') > IB.baseRegen && regenFactor(BALANCE, 3, 'palace') < 1);
  assert.equal(regenFactor(BALANCE, 9, 'palace'), regenFactor(BALANCE, 6, 'palace'), '최대 수 넘게는 안 셈');
  // 관리자 옵션에서 1개당 값을 바꾸면 그대로 따라감 (2026-12-01)
  const b2 = structuredClone(BALANCE);
  b2.inkwell.perWellByMap.palace = 0.3;
  assert.ok(Math.abs(regenFactor(b2, 2, 'palace') - (IB.baseRegen + 0.6)) < 1e-9);
});

// 2026-12-02 사용자 B안: 낮은 소품(상자) 바로 뒤에 놓은 병은 멀리 있는 플레이어 눈에 안 보인다 (벽만 보던 예전 검사로는 보였음)
test('잉크병: 상자 바로 뒤는 가려진 자리 (B안)', () => {
  const map = createMap('palace');
  let found = 0;
  for (const c of map.solids.filter((p) => p.kind === 'crate')) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
      const ux = Math.cos(a), uz = Math.sin(a);
      const p = { x: c.x + ux * 8, z: c.z + uz * 8 };
      const w = { x: c.x - ux * 1.1, z: c.z - uz * 1.1 };
      if (!map.isFloor(p.x, p.z) || !map.isFloor(w.x, w.z) || !map.lineOfSight(p.x, p.z, w.x, w.z)) continue;
      assert.equal(wellInSight(BALANCE, map, p, w.x, w.z), false, '상자 뒤인데 보임');
      found++;
    }
  }
  assert.ok(found > 0, '시험할 상자 자리가 없음');
  // 트인 곳(가운데 근처에서 2m 떨어진 곳)은 여전히 보인다
  const { x, z } = map.spawn;
  assert.equal(wellInSight(BALANCE, map, { x, z }, x + 2, z), map.lineOfSight(x, z, x + 2, z));
});
