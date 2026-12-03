// node --test tests/  (설치할 것 없음)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const opt = { boss: false, allIn: false, ink: 300, frenzy: false, inkProfile: { bossHp: 1 }, bossReadyIn: 0 };
const circle = (cx, cy, r, c, w = 14, n = 60) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    p.push(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r));
  }
  return { c, w, p };
};
const fill = (cx, cy, r, c) => {
  const s = [];
  for (let rr = r; rr > 0; rr -= 10) s.push(circle(cx, cy, rr, c));
  return s;
};
const star = (cx, cy, r1, r2, k, c) => {
  const p = [];
  for (let i = 0; i <= k * 2; i++) {
    const a = (i / (k * 2)) * Math.PI * 2;
    const r = i % 2 ? r2 : r1;
    p.push(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r));
  }
  return { c, w: 12, p };
};

test('빈 그림과 너무 작은 그림은 소환 불가', () => {
  assert.equal(judge.judge([], opt).ok, false);
  assert.equal(judge.judge([circle(256, 256, 30, 1)], opt).ok, false);
});

test('속성은 색과 무관하게 술래가 고른 것 (C안), 안 고르면 기본', () => {
  const red = fill(256, 256, 120, 2);
  assert.deepEqual(judge.judge(red, { ...opt, attr: 'blue' }).attrs.map((a) => a.key), ['blue']);
  const plain = judge.judge(red, opt);
  assert.ok(plain.ok);
  assert.deepEqual(plain.attrs, []);
  assert.deepEqual(judge.judge(red, { ...opt, attr: 'nope' }).attrs, []);
});

test('몬스터 키는 천장 아래 (보스·초대형·비행 포함)', () => {
  const big = fill(256, 256, 250, 2);
  for (const o of [{ boss: true }, { boss: true, allIn: true }]) {
    const r = judge.judge(big, { ...opt, ...o });
    assert.ok(r.stats.flyY + r.stats.height <= 5.4 + 1e-6, JSON.stringify(r.stats));
  }
});

test('날개 → 비행, 날개 끝은 촉수로 치지 않음', () => {
  const s = [circle(256, 300, 80, 1), { c: 1, w: 14, p: [200, 250, 60, 90, 120, 240, 200, 280] }, { c: 1, w: 14, p: [312, 250, 452, 90, 392, 240, 312, 280] }, ...fill(256, 300, 60, 2)];
  const r = judge.judge(s, opt);
  assert.equal(r.traits.fly, true);
  assert.equal(r.traits.limbs, 0);
});

test('가시 별 → 돌진', () => {
  assert.equal(judge.judge([star(256, 256, 200, 110, 8, 1)], opt).traits.dash, true);
});

test('옆으로 뻗은 긴 촉수 → 원거리, 몸 아래로 내려간 건 다리 (2026-12-03 부위 판정)', () => {
  const body = fill(256, 200, 70, 5);
  const side = judge.judge([...body, { c: 5, w: 16, p: [190, 210, 110, 185, 10, 205] }, { c: 5, w: 16, p: [322, 210, 402, 185, 502, 205] }], opt);
  assert.ok(side.stats.ranged > 0, JSON.stringify(side.traits.parts));
  const down = judge.judge([...body, { c: 5, w: 16, p: [230, 260, 220, 360, 235, 470] }, { c: 5, w: 16, p: [282, 260, 292, 360, 277, 470] }], opt);
  assert.equal(down.stats.ranged, 0);
  assert.equal(down.traits.parts.leg, 2);
});

test('보스는 잉크 2배, HP 3배', () => {
  const s = fill(256, 256, 120, 2);
  const n = judge.judge(s, opt);
  const b = judge.judge(s, { ...opt, boss: true });
  assert.equal(b.cost, n.cost * 2);
  assert.equal(b.stats.hp, n.stats.hp * 3);
});

test('잉크 부족·보스 대기·최후 발악 올인 금지', () => {
  const s = fill(256, 256, 120, 2);
  assert.equal(judge.judge(s, { ...opt, ink: 3 }).ok, false);
  assert.equal(judge.judge(s, { ...opt, boss: true, bossReadyIn: 10 }).ok, false);
  assert.equal(judge.judge(s, { ...opt, boss: true, allIn: true, frenzy: true }).ok, false);
  assert.equal(judge.judge(s, { ...opt, frenzy: true }).cost, 0);
});

test('자유 색: 가장 가까운 기본 색이 속성, 방장은 rgb 로 다시 계산 (조작 방지)', async () => {
  const { nearestPaletteIndex, PALETTE: P } = await import('../src/shared/attributes.js');
  const { sanitizeStrokes } = await import('../src/shared/judge/Judge.js');
  const key = (hex) => P[nearestPaletteIndex(parseInt(hex.slice(1), 16))].key;
  assert.equal(key('#8b0000'), 'red');
  assert.equal(key('#4fc3f7'), 'blue');
  assert.equal(key('#663399'), 'purple');
  assert.equal(key('#111111'), 'black');
  assert.equal(key('#164cd9'), 'blue');   // 진한 파랑은 파랑
  assert.equal(key('#888888'), 'black');  // 회색 = 방어
  assert.equal(key('#ff9900'), 'yellow'); // 주황은 노랑 쪽
  // 보라색인데 빨강(2)이라고 속여 보내도 방장이 보라(5)로 고친다
  const [s] = sanitizeStrokes([{ c: 2, rgb: 0x663399, w: 18, p: [10, 10, 100, 100] }], P.length);
  assert.equal(P[s.c].key, 'purple');
});

test('인원수 보정: monHp·monDmg 가 HP·근접·화상/독에 곱해지고, 없으면 그대로 (2026-11-30 밸런스)', () => {
  const s = fill(256, 256, 120, 5);
  const one = judge.judge(s, { ...opt, attr: 'purple', inkProfile: { bossHp: 1 } });
  const four = judge.judge(s, { ...opt, attr: 'purple', inkProfile: { bossHp: 1, monHp: 2, monDmg: 1.5 } });
  assert.ok(one.ok && four.ok);
  assert.equal(four.stats.hp, Math.round(one.stats.hp * 2));
  assert.equal(four.stats.dps, Math.round(one.stats.dps * 1.5 * 100) / 100);
  assert.equal(four.stats.onHit.poison.dps, one.stats.onHit.poison.dps * 1.5);
  assert.equal(ATTRIBUTES.purple.onHit.poison.dps, one.stats.onHit.poison.dps, '속성 표 원본은 바뀌지 않는다');
  for (const n of [1, 2, 3, 4]) {
    const p = BALANCE.ink.byPlayers[n];
    assert.ok(p.monHp > 0 && p.monDmg > 0, n + '인 보정 값');
  }
});

test('맵 보정: 인원수 보정에 맵 배율이 곱해지고, 표에 없는 맵은 그대로 (2026-11-30)', async () => {
  const { inkProfileFor } = await import('../src/shared/inkProfile.js');
  const p = BALANCE.ink.byPlayers[4], m = BALANCE.ink.byMap.maze;
  const a = inkProfileFor(BALANCE, { playerCount: 4, mapId: 'maze' });
  assert.equal(a.monDmg, p.monDmg * m.monDmg);
  assert.equal(a.monHp, p.monHp * m.monHp);
  assert.equal(a.max, p.max);
  const none = inkProfileFor(BALANCE, { playerCount: 4, mapId: 'nowhere' });
  assert.equal(none.monDmg, p.monDmg);
  assert.equal(inkProfileFor(BALANCE, { playerCount: 9 }).max, p.max, '4명 넘으면 4인 표');
});
