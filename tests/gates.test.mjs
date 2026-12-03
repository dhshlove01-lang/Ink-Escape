import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/server/Match.js';
import { createMap } from '../src/shared/map/maps.js';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { MSG } from '../src/shared/protocol.js';
import { COMMANDS } from '../src/server/commands.js';
import { TILE, CELL } from '../src/shared/map/GameMap.js';
import { FlowField } from '../src/server/nav/FlowField.js';
import { nearestLever } from '../src/shared/gates.js';

// 레버 문 (2026-12-03 사용자, 미로)

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const G = BALANCE.gate;

function match() {
  const m = new Match({
    balance: BALANCE, map: createMap('maze'), judge, paletteLength: PALETTE.length,
    roster: { taggerId: 't', taggerName: 'T', players: [{ id: 'p1', name: 'A', animal: 'rabbit_red' }] },
    solo: false, settings: { matchSeconds: 600, prepSeconds: 0 }, rng: () => 0.5,
    out: { emit: () => {}, sendTo: () => {} },
  });
  return m;
}

test('미로 레버 문 2개: 문 칸은 바닥, 레버는 벽 칸 면 위', () => {
  const map = createMap('maze');
  assert.equal(map.gates.length, 2);
  for (const g of map.gates) {
    for (const [cx, cy] of g.cells) assert.equal(map.tile(cx, cy), TILE.FLOOR);
    assert.equal(g.levers.length, 2);
    for (const l of g.levers) {
      assert.equal(map.tile(l.cx, l.cy), TILE.WALL);
      assert.equal(map.tile(l.cx + l.nx, l.cy + l.nz), TILE.FLOOR); // 레버 앞은 바닥
    }
  }
  assert.equal(createMap('palace').gates.length, 0);
});

test('닫힌 문은 벽: 이동·시야·길찾기가 막히고, 열면 다시 지나감', () => {
  const map = createMap('maze');
  const g = map.gates[0]; // 북쪽 팔 (가로 줄)
  const n = { x: g.center.x, z: g.center.z - 3 * CELL }, s = { x: g.center.x, z: g.center.z + 3 * CELL };
  assert.ok(map.lineOfSight(n.x, n.z, s.x, s.z));
  map.setGate(0, true);
  assert.ok(!map.lineOfSight(n.x, n.z, s.x, s.z));
  assert.ok(map.solidAt(g.center.x, g.center.z));
  assert.ok(!map.isFloor(g.center.x, g.center.z));
  const pos = map.collideCircle(g.center.x, g.center.z - 0.3, 0.4); // 문 안에 있던 몸은 밖으로 밀려남
  assert.ok(!map.solidAt(pos.x, pos.z));
  // 돌아가는 길이 있어 길찾기는 이어지지만 더 멀다
  const f = new FlowField(map).build(Math.floor(s.x / CELL), Math.floor(s.z / CELL));
  const far = f.at(Math.floor(n.x / CELL), Math.floor(n.z / CELL));
  map.setGate(0, false);
  const f2 = new FlowField(map).build(Math.floor(s.x / CELL), Math.floor(s.z / CELL));
  const near = f2.at(Math.floor(n.x / CELL), Math.floor(n.z / CELL));
  assert.ok(near > 0 && far > near + 10, `돌아감 ${far} > 곧장 ${near}`);
});

test('레버: 가까이서만, 닫은 뒤·연 뒤 대기시간', () => {
  const m = match();
  const p = m.players.get('p1');
  const l = m.map.gates[1].levers[0];
  Object.assign(p, { x: l.x + l.nx * 1.2, z: l.z + l.nz * 1.2 });
  assert.equal(nearestLever(m.map, p.x, p.z, G.reach)?.gate, 1);
  const pull = () => COMMANDS[MSG.LEVER](m, p, { i: 1 });
  pull();
  assert.ok(m.map.closedGates.has(1));
  assert.deepEqual(m.snapshot().gt[1], [1, G.reopenLockSec]);
  m.time += G.reopenLockSec - 1;
  pull();
  assert.ok(m.map.closedGates.has(1), '대기 중엔 못 엶');
  m.time += 1;
  pull();
  assert.ok(!m.map.closedGates.has(1));
  m.time += G.recloseLockSec - 0.5;
  pull();
  assert.ok(!m.map.closedGates.has(1), '연 뒤 대기 중엔 못 닫음');
  m.time += 1;
  Object.assign(p, { x: l.x + l.nx * 8, z: l.z + l.nz * 8 });
  pull();
  assert.ok(!m.map.closedGates.has(1), '멀면 못 당김');
});
