import test from 'node:test';
import assert from 'node:assert/strict';
import { NavigationSystem, MonsterSystem } from '../src/server/systems/MonsterSystem.js';
import { BALANCE } from '../src/config/balance.js';
import { createMap } from '../src/shared/map/maps.js';
import { PSTATE } from '../src/shared/protocol.js';

// 2026-11-29 사용자: 보스가 통·상자 앞에서 직선으로만 오다가 막혀 못 온다 → 막히면 돌아와야 한다.

test('길: 몸 폭 경로 검사 — 통이 가운데 있으면 막힘, 비켜 있으면 열림', () => {
  const map = createMap('palace');
  const barrel = map.props.find((p) => p.kind === 'barrel');
  const r = 1.6;
  // 통을 가로지르는 짧은 선
  assert.equal(map.clearPath(barrel.x - 3, barrel.z, barrel.x + 3, barrel.z, r), false);
  // 홀 한가운데(소품 없는 곳)는 열림
  const b = map.bounds;
  assert.equal(map.clearPath(b.x - 6, b.z - 14, b.x + 6, b.z - 14, 0.5), map.lineOfSight(b.x - 6, b.z - 14, b.x + 6, b.z - 14));
});

function fakeMatch(map, player, mon) {
  return {
    b: BALANCE, map, time: 0,
    players: new Map([[player.id, player]]),
    monsters: new Map([[mon.id, mon]]),
    tagger: { aug: {} },
    targets: () => [player],
    damagePlayer() {},
    fireProjectile() {},
    emit() {},
  };
}

test('보스: 앞을 통이 막아도 돌아서 플레이어에게 온다', () => {
  const map = createMap('palace');
  const r = 1.6;
  // 통을 사이에 두고 양쪽에 둘 다 설 수 있는 자리를 찾는다
  let setup = null;
  for (const bar of map.props.filter((p) => p.kind === 'barrel' || p.kind === 'crate')) {
    for (let a = 0; a < Math.PI * 2 && !setup; a += Math.PI / 8) {
      const ux = Math.cos(a), uz = Math.sin(a);
      const mx = bar.x - ux * 3.2, mz = bar.z - uz * 3.2;
      const px = bar.x + ux * 5, pz = bar.z + uz * 5;
      if (!map.isFloor(mx, mz) || !map.isFloor(px, pz)) continue;
      const c = map.collideCircle(mx, mz, r);
      if (Math.hypot(c.x - mx, c.z - mz) > 0.05) continue; // 보스가 그 자리에 들어가야
      if (!map.lineOfSight(mx, mz, px, pz) || map.clearPath(mx, mz, px, pz, r)) continue; // 눈엔 보이지만 몸은 막힘
      setup = { mx, mz, px, pz };
    }
    if (setup) break;
  }
  assert.ok(setup, '시험할 자리를 찾음');
  const player = { id: 'p1', state: PSTATE.ALIVE, x: setup.px, z: setup.pz, afk: false };
  const mon = {
    id: 1, x: setup.mx, z: setup.mz, y: 0,
    stats: { radius: r, speed: 3, reach: 1.8, dps: 10, height: 4, width: 3.2 },
    target: null, retargetAt: 0, dashReadyAt: 1e9, dashUntil: 0, rangedReadyAt: 1e9,
  };
  const m = fakeMatch(map, player, mon);
  const nav = new NavigationSystem(map);
  const sys = new MonsterSystem({ nav });
  const dt = 1 / 30;
  let reached = false;
  for (let i = 0; i < 30 * 12 && !reached; i++) {
    m.time += dt;
    nav.update(m, dt);
    sys.update(m, dt);
    if (Math.hypot(mon.x - player.x, mon.z - player.z) <= r + 1.2) reached = true;
  }
  assert.ok(reached, `12초 안에 닿음 (남은 거리 ${Math.hypot(mon.x - player.x, mon.z - player.z).toFixed(2)})`);
});

// 2026-11-30 사용자: 케이크 꼭대기 같은 높은 곳 = 날개·원거리가 닿게. 걷는 몬스터는 못 올라오고, 높이 차가 크면 근접도 안 닿는다
test('높은 곳: 날개 몬스터는 케이크 꼭대기 플레이어까지 날아올라 때리고, 걷는 몬스터는 아래에서 못 때린다', () => {
  const map = createMap('artroom');
  const cake = map.props.find((p) => p.kind === 'cake');
  const top = Math.max(...map.props.filter((p) => p.kind === 'caketier' && p.h).map((p) => p.h));
  const run = (fly) => {
    const player = { id: 'p1', state: PSTATE.ALIVE, x: cake.x + 1.9, z: cake.z, y: top, afk: false };
    const mon = {
      id: 1, x: cake.x + 9, z: cake.z, y: fly ? 1 : 0,
      stats: { radius: 0.6, speed: 4, reach: 1.2, dps: 10, height: 1.5, width: 1.5, fly, flyY: fly ? 1 : 0 },
      target: null, retargetAt: 0, dashReadyAt: 1e9, dashUntil: 0, rangedReadyAt: 1e9,
    };
    const m = fakeMatch(map, player, mon);
    let hurt = 0;
    m.damagePlayer = (p, dmg) => (hurt += dmg);
    const nav = new NavigationSystem(map);
    const sys = new MonsterSystem({ nav });
    for (let i = 0; i < 30 * 15; i++) {
      m.time += 1 / 30;
      nav.update(m, 1 / 30);
      sys.update(m, 1 / 30);
    }
    return { hurt, y: mon.y };
  };
  const flyer = run(true), walker = run(false);
  assert.ok(flyer.y > top, `날개 몬스터가 케이크 위로 올라감 (${flyer.y.toFixed(2)})`);
  assert.ok(flyer.hurt > 0, '날개 몬스터가 때림');
  assert.equal(walker.hurt, 0, '걷는 몬스터는 아래에서 못 때림');
  // 시야: 바닥 몬스터 눈에서 케이크 가장자리(1층) 사람은 보이고, 꼭대기 한가운데 사람은 층에 가려 안 보인다
  assert.ok(map.sightLine(cake.x + 12, 1.5, cake.z, cake.x + 5.5, 4.5 + 0.9, cake.z), '1층 가장자리는 보임');
  assert.equal(map.sightLine(cake.x + 12, 1.5, cake.z, cake.x + 1.9, top + 0.9, cake.z), false, '꼭대기 가운데는 가려짐');
});

// 2026-12-01 사용자: 초대형이 소품 틈에 낀다 → 큰 몸(반지름 1.6)은 여유 1.5m 이상인 칸으로만 다니고, 그 길로 모든 방·탈출문에 갈 수 있어야 한다
test('큰 몸 길: 세 맵 모두 시작 지점에서 모든 방과 탈출문까지 넓은 길이 있다', async () => {
  const { FlowField } = await import('../src/server/nav/FlowField.js');
  for (const id of ['palace', 'maze', 'artroom']) {
    const map = createMap(id);
    const f = new FlowField(map, Infinity, 1.5).build(Math.floor(map.spawn.x / 2), Math.floor(map.spawn.z / 2));
    const near = (x, z) => {
      const cx = Math.floor(x / 2), cy = Math.floor(z / 2);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (f.at(cx + dx, cy + dy) >= 0) return true;
      return false;
    };
    for (const c of map.roomCenters) assert.ok(near(c.x, c.z), `${id} 방 (${c.x.toFixed(0)},${c.z.toFixed(0)})`);
    for (const d of map.doors) assert.ok(near(d.center.x - d.dir.x * 6, d.center.z - d.dir.z * 6), `${id} ${d.name}`);
  }
});

// 2026-12-03 사용자 "공중몹이 플레이어 못 때리네": 3m 위를 날면 근접 높이 검사(meleeReachY)에 걸려 안 닿았다 → 가까이 오면 내려와 덮친다
test('날개 몬스터: 평평한 바닥의 플레이어에게 내려와 근접 피해를 준다', () => {
  const map = createMap('palace');
  const b = map.bounds;
  const player = { id: 'p1', state: PSTATE.ALIVE, x: b.x - 6, z: b.z - 14, y: 0, afk: false };
  const mon = {
    id: 1, x: player.x + 8, z: player.z, y: BALANCE.monster.flyHeight,
    stats: { radius: 0.5, speed: 4, reach: 1.2, dps: 10, height: 1.5, width: 1.2, fly: true, flyY: BALANCE.monster.flyHeight },
    target: null, retargetAt: 0, dashReadyAt: 1e9, dashUntil: 0, rangedReadyAt: 1e9,
  };
  const m = fakeMatch(map, player, mon);
  let dmg = 0;
  m.damagePlayer = (p, d) => (dmg += d);
  const nav = new NavigationSystem(map);
  const sys = new MonsterSystem({ nav });
  for (let i = 0; i < 60 * 5; i++) {
    m.time += 1 / 60;
    nav.update(m, 1 / 60);
    sys.update(m, 1 / 60);
  }
  assert.ok(dmg > 0, `피해 ${dmg}, 몬스터 높이 ${mon.y.toFixed(2)}`);
  // 멀어지면 다시 원래 높이로
  player.x -= 30;
  for (let i = 0; i < 60 * 3; i++) {
    m.time += 1 / 60;
    nav.update(m, 1 / 60);
    sys.update(m, 1 / 60);
  }
  assert.ok(mon.y > BALANCE.monster.flyDiveY + 0.5, `멀어지면 다시 떠오름 (높이 ${mon.y.toFixed(2)})`);
});
