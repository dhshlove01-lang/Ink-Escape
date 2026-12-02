// 잉크병 규칙 (2026-11-30 사용자 기획). 방장 서버(InkWellSystem)와 술래 화면(놓을 자리 표시)이 같은 함수를 쓴다.

/** 이 맵에 동시에 놓일 수 있는 최대 잉크병 수 */
export function maxWells(b, mapId) {
  return b.inkwell.maxByMap[mapId] ?? b.inkwell.maxDefault;
}

/** 준비 시간에 술래가 공짜로 바로 놓는 처음 병 수 (최대의 절반) */
export function startWells(b, mapId) {
  return Math.floor(maxWells(b, mapId) / 2);
}

/** 이 맵에서 다 자란 병 1개당 더해지는 회복 비율 (관리자 옵션) */
export function perWell(b, mapId) {
  return b.inkwell.perWellByMap?.[mapId] ?? b.inkwell.perWellDefault;
}

/** 술래 잉크 회복 배율: 병이 0개여도 baseRegen, 다 자란 병마다 perWell 씩 (최대 수까지만 셈) */
export function regenFactor(b, grown, mapId) {
  return b.inkwell.baseRegen + perWell(b, mapId) * Math.min(grown, maxWells(b, mapId));
}

/** 병이 다 자랐나 (grownAt = 다 자라는 경기 시각) */
export const isGrown = (w, time) => time >= w.grownAt;

/**
 * 플레이어 눈(p.y + eyeH)에서 병 윗부분(wellH)이 보이나. 벽·키 큰 소품에 더해 낮은 소품(상자·통·왕좌 발판)도 가린다
 * (2026-12-02 사용자 B안) — 방장의 "보이는 곳" 검사와 플레이어 화면의 빨간 오로라가 같이 쓴다.
 */
export function wellInSight(b, map, p, x, z) {
  const w = b.inkwell;
  return map.sightLine(p.x, (p.y ?? 0) + w.eyeH, p.z, x, w.wellH, z, w.lowPropH);
}

/**
 * 잉크병을 놓을 수 있는 자리인가. 이유 키를 돌려준다 (null = 놓을 수 있음).
 * @param wells  [{x,z}] 지금 놓인 병
 * @param players [{x,z,alive}] (prep 이면 플레이어 규칙은 보지 않는다 — 준비 시간엔 플레이어가 돌아다니므로)
 */
export function wellSpotProblem({ b, map, x, z, wells, players = [], prep = false }) {
  const w = b.inkwell;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !map.isFloor(x, z)) return 'well.notFloor';
  if (map.solidAt(x + 0.5, z) || map.solidAt(x - 0.5, z) || map.solidAt(x, z + 0.5) || map.solidAt(x, z - 0.5)) return 'well.notFloor';
  if (Math.hypot(x - map.spawn.x, z - map.spawn.z) < w.minSpawnDist) return 'well.nearSpawn';
  if (wells.some((o) => Math.hypot(o.x - x, o.z - z) < w.minWellDist)) return 'well.nearWell';
  if (!prep) {
    for (const p of players) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < w.minPlayerDist) return 'well.nearPlayer';
      if (d < w.seenDist && wellInSight(b, map, p, x, z)) return 'well.seen';
    }
  }
  return null;
}
