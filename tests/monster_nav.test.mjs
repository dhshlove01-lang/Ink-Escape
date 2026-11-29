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
