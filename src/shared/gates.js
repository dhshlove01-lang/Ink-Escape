// 레버 문 공용 계산 (방장·화면이 같이 씀)

/** 다시 당길 수 있을 때까지 남은 초 (0 = 지금 당길 수 있음) */
export function gateWait(s, now) {
  return Math.max(0, (s.readyAt || 0) - now);
}

/** 위치 (x, z) 에서 당길 수 있는 가장 가까운 레버 → { gate, lever, d } 또는 null */
export function nearestLever(map, x, z, reach) {
  let best = null;
  map.gates.forEach((g, gi) => g.levers.forEach((l) => {
    const d = Math.hypot(l.x - x, l.z - z);
    if (d <= reach && (!best || d < best.d)) best = { gate: gi, lever: l, d };
  }));
  return best;
}
