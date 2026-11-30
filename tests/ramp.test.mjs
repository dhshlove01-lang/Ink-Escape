import test from 'node:test';
import assert from 'node:assert/strict';
import { GameMap, TILE, rampHeight, STEP } from '../src/shared/map/GameMap.js';
import { createMap } from '../src/shared/map/maps.js';

// 경사 소품(계단) — 2026-11-30 사용자: 궁전 왕좌 앞 계단은 밟고 올라갈 수 있어야

function flatMap(props) {
  const w = 20, h = 20;
  const cells = new Uint8Array(w * h).fill(TILE.FLOOR);
  return new GameMap({ id: 't', name: 't', w, h, cells, spawn: { x: 5, z: 5 }, doors: [], torches: [], roomCenters: [], props });
}

// 북쪽(-Z)을 보는 계단: 앞(북) 0 → 뒤(남) 1.1. ry = π
const stairs = { kind: 'stairs', x: 20, z: 20, ry: Math.PI, solid: { hx: 1.5, hz: 2 }, h: 1.1, ramp: true };

test('경사 높이: 앞 0 → 가운데 절반 → 뒤 h, 상자 밖은 가까운 끝', () => {
  assert.equal(rampHeight(stairs, 20, 18), 0); // 북쪽 끝 (앞)
  assert.ok(Math.abs(rampHeight(stairs, 20, 20) - 0.55) < 1e-9);
  assert.ok(Math.abs(rampHeight(stairs, 20, 22) - 1.1) < 1e-9); // 남쪽 끝 (뒤)
  assert.equal(rampHeight(stairs, 20, 10), 0);
});

test('걸어서 앞에서 올라가고, 옆에서는 막히고, 점프 없이 내려온다', () => {
  const map = flatMap([stairs]);
  // 플레이어처럼: 북쪽에서 남쪽으로 걸어가며 발 높이를 경사에 맞춘다
  let x = 20, z = 15, y = 0;
  for (let i = 0; i < 200 && z < 21.6; i++) {
    const p = map.collideCircle(x, z + 0.05, 0.45, y);
    x = p.x;
    z = p.z;
    y = map.groundAt(x, z, 0.2, y);
  }
  assert.ok(z >= 21.6, '계단 꼭대기 근처까지 감: ' + z.toFixed(2));
  assert.ok(y > 0.9, '꼭대기 근처 높이: ' + y.toFixed(2));
  // 꼭대기에서 앞으로 걸어 내려오면 높이가 다시 0 (점프 없이)
  for (let i = 0; i < 200 && z > 16; i++) {
    const p = map.collideCircle(x, z - 0.05, 0.45, y);
    x = p.x;
    z = p.z;
    y = map.groundAt(x, z, 0.2, y);
  }
  assert.equal(y, 0);
  // 옆(동쪽)에서 바닥 높이로 걸어 들어오면 — 그 자리 경사가 STEP 보다 높아 막힘
  assert.ok(rampHeight(stairs, 21, 21) > STEP);
  let sx = 25, sz = 21; // 뒤쪽(높이 ~0.8) 옆
  for (let i = 0; i < 100; i++) ({ x: sx, z: sz } = map.collideCircle(sx - 0.05, sz, 0.45, 0));
  assert.ok(sx > 21.5 + 0.4, '옆에서 막힘: ' + sx.toFixed(2));
  // 봇·몬스터 규칙(rampGroundAt): 앞에서 들어가면 오르고 바닥 높이에서 옆으로 뛰어오르진 못함
  assert.ok(map.rampGroundAt(20, 21.5, 0.8) > 0.8);
  assert.equal(map.rampGroundAt(20, 21.5, 0), 0);
});

test('궁전 왕좌 계단은 경사이고 몬스터 길찾기에서 막힌 칸이 아니다', () => {
  const m = createMap('palace');
  const st = m.props.find((p) => p.kind === 'stairpart' && p.ramp); // 2026-12-01: 그림(stairs)과 판정(stairpart) 분리
  assert.ok(st.ramp && st.h > 0.5);
  assert.equal(m.blocked(Math.floor(st.x / 2), Math.floor(st.z / 2)), false);
});

test('궁전 왕좌 계단: 앞에서 걸어 올라가 꼭대기 단(1.43m)에 선다', () => {
  const m = createMap('palace');
  const throne = m.props.find((p) => p.kind === 'throne');
  let x = throne.x, z = throne.z - 10, y = 0;
  for (let i = 0; i < 400 && z < throne.z - 1.3; i++) {
    const p = m.collideCircle(x, z + 0.05, 0.45, y);
    x = p.x;
    z = p.z;
    y = m.groundAt(x, z, 0.2, y);
  }
  assert.ok(z > throne.z - 2.2, '꼭대기 단까지 감: ' + (z - throne.z).toFixed(2));
  assert.ok(Math.abs(y - 1.43) < 0.01, '꼭대기 단 높이: ' + y.toFixed(2));
  for (let i = 0; i < 400 && z > throne.z - 9; i++) {
    const p = m.collideCircle(x, z - 0.05, 0.45, y);
    x = p.x;
    z = p.z;
    y = m.groundAt(x, z, 0.2, y);
  }
  assert.equal(y, 0, '걸어서 내려옴');
});
