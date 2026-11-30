import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_DRAWINGS } from '../src/shared/ai/presetDrawings.js';
import { createJudge, sanitizeStrokes } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { Lobby } from '../src/server/Lobby.js';
import { Match } from '../src/server/Match.js';
import { createMap } from '../src/shared/map/maps.js';
import { ROLE } from '../src/shared/protocol.js';
import { AI_TAGGER_ID } from '../src/server/ai/AiTagger.js';

// AI 술래 (2026-11-29 사용자: 술래 자리가 비면 AI, 미리 만든 그림 + 저장 그림, 쉬움·보통·어려움)

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });

test('AI 그림: 미리 만든 그림 10장이 모두 판정을 통과하고 날개·가시·촉수가 섞여 있다', () => {
  assert.equal(PRESET_DRAWINGS.length, 10);
  const traits = { fly: 0, dash: 0, ranged: 0 };
  for (const d of PRESET_DRAWINGS) {
    const s = sanitizeStrokes(d.strokes, PALETTE.length);
    assert.ok(s, d.name + ' 데이터 검사 통과');
    const r = judge.judge(s, { ink: 999, inkProfile: { bossHp: 1 }, bossReadyIn: 0, attr: null });
    assert.ok(r.ok, d.name + ' 판정 통과');
    if (r.stats.fly) traits.fly++;
    if (r.stats.dash) traits.dash++;
    if (r.stats.ranged) traits.ranged++;
  }
  assert.ok(traits.fly >= 1 && traits.dash >= 1 && traits.ranged >= 1, JSON.stringify(traits));
});

function lobbyWith(roles) {
  const l = new Lobby();
  roles.forEach((r, i) => {
    l.join('c' + i, 'P' + i);
    if (r) l.pickRole('c' + i, r);
  });
  return l;
}

test('로비: 술래 자리가 비면 AI 술래 — 혼자, 모두 플레이어', () => {
  for (const roles of [[null], [ROLE.PLAYER], [ROLE.PLAYER, ROLE.PLAYER]]) {
    const l = lobbyWith(roles);
    l.setSettings('c0', { aiLevel: 'hard' });
    assert.equal(l.view().aiTagger, true);
    const r = l.resolveRoster();
    assert.equal(r.taggerId, AI_TAGGER_ID);
    assert.deepEqual(r.ai, { level: 'hard' });
    assert.equal(r.players.length, roles.length);
  }
});

test('로비: 사람이 술래가 될 수 있으면 AI 아님 — 술래를 누름, 둘이 랜덤', () => {
  const a = lobbyWith([ROLE.TAGGER, ROLE.PLAYER]);
  assert.equal(a.view().aiTagger, false);
  assert.equal(a.resolveRoster().taggerId, 'c0');
  const b = lobbyWith([null, null]);
  assert.equal(b.view().aiTagger, false);
  assert.ok(!b.resolveRoster().ai);
  // 혼자 술래를 누르면 플레이어가 없어 시작 못 함
  assert.ok(lobbyWith([ROLE.TAGGER]).resolveRoster().error);
});

function aiMatch(level, saved = []) {
  const map = createMap('palace');
  const roster = { taggerId: AI_TAGGER_ID, taggerName: 'AI', taggerAnimal: 'devil', ai: { level }, players: [{ id: 'p1', name: 'P', animal: 'shiba' }] };
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const m = new Match({
    balance: BALANCE, map, judge, paletteLength: PALETTE.length, roster, solo: false,
    settings: { matchSeconds: 600, prepSeconds: 0 }, rng, savedDrawings: saved, out: { emit() {}, sendTo() {} },
  });
  return m;
}

test('AI 술래: 혼자 판에서 몬스터를 소환하고, 플레이어 소환 금지 반경을 지킨다 (어려움이 쉬움보다 많이)', () => {
  const count = (level) => {
    const m = aiMatch(level);
    const p = m.players.get('p1');
    let spawned = 0, tooClose = 0;
    const seen = new Set();
    for (let i = 0; i < 30 * 90 && !m.result; i++) {
      p.hp = p.maxHp; // 플레이어가 죽지 않게 (소환 횟수만 본다)
      m.tick(1 / 30);
      for (const q of m.pending) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        spawned++;
        if (Math.hypot(q.x - p.x, q.z - p.z) < BALANCE.spawn.minPlayerDist - 0.01) tooClose++;
      }
    }
    return { spawned, tooClose };
  };
  const easy = count('easy'), hard = count('hard');
  assert.ok(easy.spawned >= 1, '쉬움도 소환함 ' + easy.spawned);
  assert.ok(hard.spawned > easy.spawned, `어려움(${hard.spawned}) > 쉬움(${easy.spawned})`);
  assert.equal(easy.tooClose + hard.tooClose, 0);
});

test('AI 술래: 저장된 사람 그림도 쓴다', () => {
  const mine = PRESET_DRAWINGS[0].strokes.map((s) => ({ ...s, c: 4 })); // 노랑으로 칠한 내 그림
  const m = aiMatch('hard', [mine]);
  let used = false;
  for (let i = 0; i < 30 * 120 && !used && !m.result; i++) {
    m.players.get('p1').hp = 100;
    m.tick(1 / 30);
    used = m.pending.some((q) => q.strokes[0].c === 4);
  }
  assert.ok(used);
});
