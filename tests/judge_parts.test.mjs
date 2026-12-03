// 부위 판정 시험 묶음 (2026-12-03, shared/judge/detectors/parts.js · balance.judge.parts)
// 그림: tests/fixtures/drawings.mjs. 사람 그림에서 틀린 판정이 나오면 그림 + 여기 기대값을 더하고 balance.judge.parts 를 맞춘다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { DRAWINGS } from './fixtures/drawings.mjs';

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const opt = { boss: false, allIn: false, ink: 999, frenzy: false, inkProfile: { bossHp: 1 }, bossReadyIn: 0 };

// 그림 → 기대 부위 개수(적은 것만 검사) · 능력
const EXPECT = {
  bat: { parts: { wing: 2, head: 1, spike: 0 }, fly: true, dash: false, ranged: false },
  bird: { parts: { wing: 2, arm: 0 }, fly: true, dash: false, ranged: false },
  cheer: { parts: { arm: 2, leg: 2, head: 1, wing: 0 }, fly: false, dash: false, ranged: false },
  rabbit: { parts: { ear: 2, wing: 0 }, fly: false, dash: false, ranged: false },
  giant: { parts: { arm: 2, leg: 2, head: 1, wing: 0 }, fly: false, dash: false, ranged: true },
  spider: { parts: { leg: 8, arm: 0, wing: 0 }, fly: false, dash: false, ranged: false },
  urchin: { parts: { spike: 8, wing: 0 }, fly: false, dash: true, ranged: false },
  dragon: { parts: { wing: 1, leg: 2 }, fly: true, dash: false },
};

for (const [name, e] of Object.entries(EXPECT)) {
  test(`부위 판정: ${name}`, () => {
    const r = judge.judge(DRAWINGS[name], opt);
    assert.ok(r.ok, r.reason);
    const got = r.traits.parts;
    for (const [k, v] of Object.entries(e.parts)) assert.equal(got[k], v, `${name} ${k}: ${JSON.stringify(got)}`);
    assert.equal(r.stats.fly, e.fly, `${name} 비행`);
    assert.equal(r.stats.dash, e.dash, `${name} 돌진`);
    if (e.ranged !== undefined) assert.equal(r.stats.ranged > 0, e.ranged, `${name} 원거리 ${r.stats.ranged}`);
  });
}

test('부위 판정은 빠르다 (미리보기가 그리는 중에도 돈다)', () => {
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) judge.judge(DRAWINGS.spider, opt);
  assert.ok((performance.now() - t0) / 20 < 25, '한 번에 25ms 미만');
});
