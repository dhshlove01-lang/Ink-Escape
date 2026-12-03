import test from 'node:test';
import assert from 'node:assert/strict';
import { createMap } from '../src/shared/map/maps.js';

test('궁전 맵: 둥근 벽 밖으로 못 나가고, 소품에 부딪히고, 문 입구는 열려 있다', () => {
  const m = createMap('palace');
  const b = m.bounds;
  // 둥근 벽: 동남쪽(문 없음)으로 밀면 반지름 안으로 돌아온다
  const out = m.collideCircle(b.x + 30, b.z + 30, 0.4);
  assert.ok(Math.hypot(out.x - b.x, out.z - b.z) <= b.r - 0.4 + 1e-6);
  // 왕좌(상자)·통(원) 안으로 들어가면 밖으로 밀린다
  for (const p of m.solids) {
    if (p.kind === 'thronepart') continue; // 서로 붙은 세 덩어리라 가운데에서 밀면 옆 덩어리로 — 아래 시험에서 따로 본다
    const q = m.collideCircle(p.x + 0.05, p.z + 0.05, 0.4);
    assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > 0.3, `${p.kind} 통과`);
    assert.equal(m.isFloor(p.x, p.z), false, `${p.kind} 위가 바닥으로 잡힘`);
  }
  // 키 큰 소품(왕좌)은 총알·시야를 막는다
  const th = m.props.find((p) => p.kind === 'throne');
  assert.ok(m.raycast(th.x, th.z - 8, 0, 1, 20) < 8.5); // 앉는 자리(키 큰 소품)에서 막힘
  // 북쪽 문 입구: 둥근 벽이 막지 않는다 (문 칸까지 걸어갈 수 있음)
  const n = m.doors.find((d) => d.name === 'door.north');
  const front = m.collideCircle(n.center.x, n.center.z + 2.5, 0.4);
  assert.ok(Math.abs(front.z - (n.center.z + 2.5)) < 1e-6);
  // 문이 열리면 그 칸에 들어가 탈출 판정
  m.setOpenDoor(m.doors.indexOf(n));
  assert.ok(m.inOpenDoor(n.center.x, n.center.z));
  // 소환·보급 자리: 스폰·방 중심은 바닥
  assert.ok(m.isFloor(m.spawn.x, m.spawn.z));
  for (const c of m.roomCenters) assert.ok(m.isFloor(c.x, c.z));
});

test('소품 위에 올라서기: 점프로 닿는 높이(윗면 근처 이상)면 막지 않고 발판이 된다', () => {
  const m = createMap('palace');
  const crate = m.solids.find((p) => p.kind === 'crate');
  // 바닥에서는 막힘
  const q = m.collideCircle(crate.x + 0.05, crate.z, 0.45, 0);
  assert.ok(Math.hypot(q.x - crate.x, q.z - crate.z) > 0.5);
  assert.equal(m.groundAt(crate.x, crate.z, 0.2, 0.5), 0); // 윗면보다 한참 아래: 발판 아님
  // 점프해서 윗면보다 높으면 지나가고, 위에 서면 발판 높이 = 윗면
  const over = m.collideCircle(crate.x + 0.05, crate.z, 0.45, crate.h + 0.1);
  assert.ok(Math.abs(over.x - (crate.x + 0.05)) < 1e-6);
  assert.equal(m.groundAt(crate.x, crate.z, 0.2, crate.h + 0.05), crate.h);
  // 왕좌 (2026-12-02): 앉는 자리는 계단 위 단·발받침에서 점프로 닿고, 등받이는 점프 최고 높이(jumpV²/2g)보다 높아 못 올라감
  const parts = m.solids.filter((p) => p.kind === 'thronepart').sort((a, b) => a.h - b.h);
  const jump = 7 * 7 / (2 * 20);
  assert.ok(parts[0].h <= jump && parts[1].h - parts[0].h <= jump, '발받침 → 앉는 자리 점프');
  assert.ok(parts[2].h > parts[1].h + jump, '등받이는 못 오름');
  assert.equal(m.groundAt(parts[1].x, parts[1].z, 0.2, parts[1].h + 0.05), parts[1].h);
  // 계단 손잡이: 계단 위(경사 높이)에서도 손잡이 쪽으로 못 지나감
  const rail = m.solids.find((p) => p.kind === 'stairrail');
  const qr = m.collideCircle(rail.x, rail.z, 0.45, 1.0);
  assert.ok(Math.abs(qr.x - rail.x) > 0.3, '손잡이 통과');
});

// 2026-11-30 사용자 "거대 나라" 미술실: 소품 3배 · 탁자·책상 밑으로 지나가기 · 케이크를 빙 도는 마카롱 계단
test('미술실: 키 작은 몸은 탁자·책상 밑으로, 큰 몸은 막힘 · 보스도 모든 방·문에 간다 · 마카롱 계단은 한 칸 1m 이하', async () => {
  const { FlowField } = await import('../src/server/nav/FlowField.js');
  const { CELL } = await import('../src/shared/map/GameMap.js');
  const { BALANCE } = await import('../src/config/balance.js');
  const m = createMap('artroom');
  const H = BALANCE.player.height;
  const table = m.props.find((p) => p.kind === 'bigtable');
  const at = { x: table.x, z: table.z + 1.6 }; // 탁자 앞쪽 반 밑
  let q = m.collideCircle(at.x, at.z, 0.45, 0, H);
  assert.ok(Math.hypot(q.x - at.x, q.z - at.z) < 0.01, '플레이어는 탁자 밑에 선다');
  q = m.collideCircle(at.x, at.z, 0.45, 0, 3);
  assert.ok(Math.hypot(q.x - at.x, q.z - at.z) > 1, '키 3m 몬스터는 밀려난다');
  q = m.collideCircle(table.x, table.z, 0.45, 0, H);
  assert.ok(Math.hypot(q.x - table.x, q.z - table.z) > 0.3, '가운데 긴 가로대는 막는다');
  const desk = m.props.find((p) => p.kind === 'desk');
  q = m.collideCircle(desk.x, desk.z + 0.5, 0.45, 0, H);
  assert.ok(Math.hypot(q.x - desk.x, q.z - desk.z - 0.5) < 0.01, '책상 무릎 자리에 들어간다');
  for (const top of [Infinity, H]) {
    const f = new FlowField(m, top).build(Math.floor(m.spawn.x / CELL), Math.floor(m.spawn.z / CELL));
    for (const c of m.roomCenters) assert.ok(f.at(Math.floor(c.x / CELL), Math.floor(c.z / CELL)) >= 0, `방 (${c.x},${c.z}) 길 있음`);
    for (const d of m.doors) assert.ok(f.at(d.cells[0][0] - d.dir.x * 2, d.cells[0][1] - d.dir.z * 2) >= 0, d.name + ' 길 있음');
  }
  const steps = m.props.filter((p) => p.kind === 'macaron');
  const tiers = m.props.filter((p) => p.kind === 'caketier').map((p) => p.h);
  const floor = steps.filter((s) => !s.y), up = steps.filter((s) => s.y);
  const heights = [0, ...floor.map((s) => s.h), ...up.map((s) => s.h), tiers[1], tiers[2]];
  // 마카롱은 딸기·서로와 겹치지 않는다 (2026-11-30 사용자: 딸기와 겹친 하늘색 마카롱)
  const round = [...steps, ...m.props.filter((p) => p.kind === 'cakeberry')];
  for (let i = 0; i < round.length; i++) for (let j = i + 1; j < round.length; j++) {
    const a = round[i], b = round[j];
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.solid.r + b.solid.r - 0.01, `${a.kind}(${a.h}) · ${b.kind}(${b.h}) 겹침`);
  }
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] - heights[i - 1] <= 1.0 + 1e-9, `계단 ${heights[i - 1]} → ${heights[i]}`);
});

// 2026-12-02 사용자: 케이크 꼭대기에서 쏘면 몬스터가 잘 안 맞음 → 총알은 높이까지 보고 키 큰 소품 위로 지나간다
test('총알 거리: 케이크 위에서 아래로 쏘면 밖으로 나가고, 발밑으로 쏘면 윗면에서 멈추고, 바닥에서는 케이크가 막는다', () => {
  const m = createMap('artroom');
  const cake = m.props.find((p) => p.kind === 'caketier' && p.h === 10.35);
  const eye = cake.h + 1.5;
  const ox = cake.x + 2.0, oz = cake.z; // 3층 가장자리 (체리 밖)
  // 바깥쪽 아래로 45° → 케이크 층들 위를 지나 바닥까지 (벽이 먼저면 그 거리)
  const d = { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 };
  const far = m.shotDistance(ox, eye, oz, d.x, d.y, d.z, 40);
  assert.ok(far > 8, `케이크 윗면에 막힘 ${far}`);
  // 거의 수직으로 발밑 → 3층 윗면(1.5m 아래)에서 멈춤
  const down = { x: 0.1, y: -0.995, z: 0 };
  const t = m.shotDistance(ox, eye, oz, down.x, down.y, down.z, 40);
  assert.ok(Math.abs(eye + down.y * t - cake.h) < 1e-6, `발밑 윗면 ${t}`);
  // 바닥 높이에서 케이크를 향해 수평으로 → 1층 옆면에 막힘
  const side = m.shotDistance(cake.x + 12, 1.5, cake.z, -1, 0, 0, 40);
  assert.ok(Math.abs(side - 6) < 0.01, `1층 옆면 ${side}`);
});

test('궁전 양옆 네모 방: 홀에서 통로로 걸어 들어가 바깥벽 탈출문까지 가고, 방 벽은 막는다 · 몬스터도 간다', async () => {
  const { FlowField } = await import('../src/server/nav/FlowField.js');
  const { CELL } = await import('../src/shared/map/GameMap.js');
  const m = createMap('palace');
  const b = m.bounds;
  assert.equal(m.annexes.length, 2);
  for (const a of m.annexes) {
    const west = a.side === 'west';
    const sx = west ? -1 : 1;
    const d = m.doors.find((x) => x.name === (west ? 'door.west' : 'door.east'));
    // 둥근 벽 안(석상 바깥쪽)에서 문 쪽으로 곧장 걷기 — 0.2m 씩, 벽·소품에 밀려도 계속 나아가야 함
    let x = b.x + sx * 23, z = b.z;
    for (let i = 0; i < 300; i++) ({ x, z } = m.collideCircle(x + sx * 0.2, z, 0.45));
    assert.ok(Math.abs(x - d.center.x) < 2.5, `${a.side} 문까지 못 감: x=${x.toFixed(2)} 문=${d.center.x}`);
    assert.ok(Math.abs(z - b.z) < 0.5);
    m.setOpenDoor(m.doors.indexOf(d));
    assert.ok(m.inOpenDoor(d.center.x, d.center.z));
    // 방 가운데는 바닥(소환 가능), 남북 벽 밖으로는 못 나감
    const rx = (a.room.x0 + a.room.x1) / 2;
    assert.ok(m.isFloor(rx + 0.0, b.z - 3.5));
    const n = m.collideCircle(rx, a.room.z0 - 0.5, 0.45);
    assert.ok(n.z >= a.room.z0 + 0.45 - 1e-6, `${a.side} 북쪽 벽 통과`);
    // 통로 옆(둥근 벽 뒤 틈)으로는 못 감: 통로 바로 옆 칸에서 홀 바깥쪽으로 밀면 돌아온다
    const s = m.collideCircle(b.x + sx * (b.r + 0.5), b.z + 4.6, 0.45);
    assert.ok(Math.hypot(s.x - b.x, s.z - b.z) <= b.r + 0.01 || Math.abs(s.z - b.z) <= 3 - 0.45 + 1e-6, `${a.side} 통로 옆 틈`);
  }
  // 몬스터 길찾기: 스폰에서 양옆 방 가운데(보스 반지름 1.6 까지)·모든 문 앞(1.4 까지 — 1.6 은 넓히기 전에도 문 칸 앞에서 막힘)까지 길이 있다
  for (const r of [0, 1.4, 1.6]) {
    const f = new FlowField(m, Infinity, r).build(Math.floor(m.spawn.x / CELL), Math.floor(m.spawn.z / CELL));
    for (const c of m.roomCenters) assert.ok(f.at(Math.floor(c.x / CELL), Math.floor(c.z / CELL)) >= 0, `r${r} 방 (${c.x},${c.z}) 길 있음`);
    if (r <= 1.4) for (const d of m.doors) assert.ok(f.at(d.cells[0][0] - d.dir.x * 2, d.cells[0][1] - d.dir.z * 2) >= 0, `r${r} ${d.name} 길 있음`);
  }
});

// 2026-12-03 사용자 사진: 궁전 기둥 옆 공중에 총알 자국 → 총알이 2m 칸 가장자리가 아니라 기둥 모양(pillarShot)에서 멈춘다
test('궁전 기둥: 칸 안이라도 기둥 옆 빈 곳은 총알이 지나가고, 기둥 몸통에서 멈추며 그 자리가 겉면이다', () => {
  const m = createMap('palace');
  const p = m._pillars[0];
  const shaft = m.pillarShot.find((s) => s.h > 3).r; // 높이 3m 의 반지름
  const shoot = (side) => m.shotDistance(p.x - 6, 3, p.z + side, 1, 0, 0, 30);
  // 가운데로 쏘면 몸통 겉면(6 − r)에서 멈춤
  const d = shoot(0);
  assert.ok(Math.abs(d - (6 - shaft)) < 1e-6, `멈춘 거리 ${d}`);
  const n = m.pillarSurface(p.x - 6 + d, 3, p.z, 0.05);
  assert.ok(n && n.x < -0.99, '맞은 자리 = 기둥 옆면, 바깥(쏜 쪽)을 봄');
  // 칸 안(가장자리 0.9m)이지만 몸통 밖 → 기둥에서 멈추지 않음 (예전엔 칸 가장자리 5m 에서 멈춤)
  assert.ok(shoot(0.8) > 6 + 1, `옆으로 지나감: ${shoot(0.8)}`);
  // 위에서 받침(낮은 층, 더 넓음) 윗면으로 내려 쏘면 그 윗면에서 멈춤
  const base = m.pillarShot[0];
  const ox = p.x - (shaft + base.r) / 2, oy = 4; // 몸통과 받침 끝 사이 바로 위
  const t = m.shotDistance(ox, oy, p.z, 0, -1, 0, 30);
  assert.ok(Math.abs(t - (oy - base.h)) < 1e-6, `받침 윗면: ${t}`);
});

// 2026-12-03 사용자 "모든 오브젝트 보이지 않는 벽을 모양에 맞추기": 기둥 칸(2m)이 통째로 막던 몸도 기둥 받침 원에서 멈춘다
test('궁전 기둥: 몸은 칸 가장자리가 아니라 받침 둘레까지 다가갈 수 있다', () => {
  const m = createMap('palace');
  const p = m._pillars[0];
  const r = 0.45, base = m.pillarShot[0].r;
  // 서쪽에서 기둥 가운데를 향해 걷기 → 받침 겉면(base + r)에서 멈춤 (예전엔 칸 가장자리 1m + r)
  let x = p.x - 4, z = p.z;
  for (let i = 0; i < 60; i++) ({ x, z } = m.collideCircle(x + 0.1, z, r));
  assert.ok(Math.abs(p.x - x - (base + r)) < 0.02, `멈춘 거리 ${(p.x - x).toFixed(3)}`);
  // 칸 모서리 쪽(기둥에서 비스듬히 1.0m)은 이제 지나갈 수 있는 빈 곳
  const c = m.collideCircle(p.x - 0.75, p.z - 0.75, 0.2);
  assert.ok(Math.hypot(c.x - (p.x - 0.75), c.z - (p.z - 0.75)) < 1e-6, '칸 모서리는 안 막음');
  assert.equal(m.solidAt(p.x - 0.9, p.z - 0.9), false);
  assert.equal(m.solidAt(p.x, p.z), true);
});
