import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobby } from '../src/server/Lobby.js';
import { Match } from '../src/server/Match.js';
import { createMap } from '../src/shared/map/maps.js';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { ROLE, PSTATE, PLAYER_ANIMALS } from '../src/shared/protocol.js';

// 봇 플레이어 (2026-11-29 사용자: 방장이 0~3명, 사람처럼 다, 실력은 AI 난이도 하나로)

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });

test('로비: 봇 수만큼 빈 플레이어 자리를 채운다 (사람+봇 최대 4, 동물 안 겹침)', () => {
  const l = new Lobby();
  l.join('c0', 'A');
  l.pickRole('c0', ROLE.PLAYER);
  l.setSettings('c0', { bots: 3, aiLevel: 'hard' });
  let r = l.resolveRoster();
  assert.equal(r.players.length, 4);
  assert.equal(r.players.filter((p) => p.bot).length, 3);
  assert.equal(r.botLevel, 'hard');
  assert.equal(new Set(r.players.map((p) => p.animal)).size, 4);
  // 사람 술래 + 봇만
  const l2 = new Lobby();
  l2.join('c0', 'T');
  l2.pickRole('c0', ROLE.TAGGER);
  l2.setSettings('c0', { bots: 2 });
  r = l2.resolveRoster();
  assert.equal(r.taggerId, 'c0');
  assert.equal(r.players.length, 2);
  // 사람 4명이면 봇 자리 없음
  const l3 = new Lobby();
  for (let i = 0; i < 5; i++) l3.join('c' + i, 'P' + i);
  l3.pickRole('c0', ROLE.TAGGER);
  l3.setSettings('c0', { bots: 3 });
  assert.equal(l3.resolveRoster().players.filter((p) => p.bot).length, 0);
});

function botMatch({ level = 'easy', n = 2, mapId = 'palace' } = {}) {
  const players = Array.from({ length: n }, (_, i) => ({ id: 'bot' + (i + 1), name: 'BOT', animal: PLAYER_ANIMALS[i % 4], bot: true }));
  let seed = 11;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ev = [];
  const m = new Match({
    balance: BALANCE, map: createMap(mapId), judge, paletteLength: PALETTE.length,
    roster: { taggerId: 'ai', taggerName: 'AI', ai: { level }, botLevel: level, players }, solo: false,
    settings: { matchSeconds: 600, prepSeconds: 0 }, rng, out: { emit: (e) => ev.push(e), sendTo() {} },
  });
  return { m, ev };
}

test('봇: 움직이고 몬스터를 쏴서 잡는다', () => {
  const { m, ev } = botMatch();
  const start = [...m.players.values()].map((p) => [p.x, p.z]);
  for (let i = 0; i < 30 * 90 && !m.result; i++) m.tick(1 / 30);
  const ps = [...m.players.values()];
  assert.ok(ps.some((p, i) => Math.hypot(p.x - start[i][0], p.z - start[i][1]) > 2), '움직였다');
  assert.ok(ev.some((e) => e.e === 'shot'), '쏘았다');
  assert.ok(ps.reduce((a, p) => a + p.kills, 0) >= 1, '몬스터를 잡았다');
});

test('봇: 문이 열리면 탈출해서 플레이어가 이긴다', () => {
  for (const mapId of ['palace', 'maze', 'artroom']) {
    const { m } = botMatch({ n: 1, mapId });
    m.systems = m.systems.filter((s) => s.constructor.name !== 'AiTagger'); // 몬스터 없이 길만 본다
    m.time = m.duration - 1;
    for (let i = 0; i < 30 * 60 && !m.result; i++) m.tick(1 / 30);
    assert.equal(m.result?.winner, 'players', mapId + ' 탈출');
    assert.ok([...m.players.values()].some((p) => p.state === PSTATE.ESCAPED));
  }
});

test('봇: 쓰러진 팀원을 살린다', () => {
  const { m } = botMatch({ n: 2 });
  m.systems = m.systems.filter((s) => s.constructor.name !== 'AiTagger');
  const [a] = [...m.players.values()];
  m.killPlayer(a);
  m.time += BALANCE.match.reviveWaitSec;
  for (let i = 0; i < 30 * 30 && a.state !== PSTATE.ALIVE; i++) m.tick(1 / 30);
  assert.equal(a.state, PSTATE.ALIVE);
});

test('로비: 악마는 술래 전용 — 플레이어는 못 고르고, 술래는 악마로 보이고 경기에서도 악마 (2026-11-30)', () => {
  const l = new Lobby({ rng: () => 0 }); // 빈 색 중 첫 번째 → a 빨강, b 노랑
  l.join('a', 'A');
  l.join('b', 'B');
  assert.ok(l.pickAnimal('a', 'devil'), '플레이어는 악마를 못 고른다');
  l.pickAnimal('a', 'rabbit_blue');
  l.pickRole('a', ROLE.TAGGER);
  l.pickRole('b', ROLE.PLAYER);
  const v = l.view();
  assert.equal(v.members.find((m) => m.id === 'a').animal, 'devil');
  assert.equal(l.pickAnimal('b', 'rabbit_blue'), null, '술래의 원래 색은 남이 가질 수 있다');
  l.pickRole('a', ROLE.PLAYER); // 다시 플레이어로 → 겹치면 빈 동물로
  const a = l.view().members.find((m) => m.id === 'a');
  assert.notEqual(a.animal, 'rabbit_blue');
  assert.notEqual(a.animal, 'devil');
  l.pickRole('a', ROLE.TAGGER);
  assert.equal(l.resolveRoster().taggerAnimal, 'devil');
  // 술래가 비어 AI 가 맡아도, 랜덤으로 술래가 돼도 악마
  const r = new Lobby();
  r.join('x', 'X');
  r.join('y', 'Y');
  assert.equal(r.resolveRoster(() => 0).taggerAnimal, 'devil');
  assert.ok(r.resolveRoster(() => 0).players.every((p) => p.animal !== 'devil'));
});

// 2026-12-01 사용자: 플레이어는 모두 토끼, 고르지 않고 들어올 때 빈 색(1P 빨강·2P 노랑·3P 초록·4P 파랑) 중 무작위 — 방에 있는 동안 그대로
test('로비: 들어올 때 서로 다른 토끼 색을 무작위로 받고, 역할을 바꿔도 그대로', () => {
  let seed = 3;
  const l = new Lobby({ rng: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
  for (let i = 0; i < 4; i++) l.join('c' + i, 'P' + i);
  const got = [...l.members.values()].map((m) => m.animal);
  assert.equal(new Set(got).size, 4);
  assert.ok(got.every((a) => PLAYER_ANIMALS.includes(a)));
  const before = l.members.get('c2').animal;
  l.pickRole('c2', ROLE.PLAYER);
  l.setReady('c2', true);
  assert.equal(l.members.get('c2').animal, before);
});
