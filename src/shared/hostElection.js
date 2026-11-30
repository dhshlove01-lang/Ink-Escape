// 계산 PC(호스트) 고르기 — 순수 함수 (통신 수단과 무관: PeerJS·Steam 모두 이 규칙, 2026-11-30).
// 지금 구조는 모든 입력이 호스트 PC 를 거친다 → 호스트에서 다른 사람까지 핑이 작을수록 모두 덜 밀린다.
// 기준: 후보에서 다른 모든 사람까지의 핑 중 **가장 나쁜 값**이 가장 작은 사람 (한 사람만 크게 밀리는 걸 막는 공정 기준).
// 같으면 지금 호스트를 유지하고, 지금 호스트보다 minGainMs 이상 좋아질 때만 옮긴다 (옮기는 동안 잠깐 멈추므로).

// rtt(a, b): a 에서 b 까지 잰 왕복 시간(ms) 또는 null(못 잼). 양쪽에서 쟀으면 평균, 한쪽만이면 그 값.
export function pairPing(rtt, a, b) {
  const x = rtt(a, b), y = rtt(b, a);
  const ok = (v) => Number.isFinite(v) && v >= 0;
  if (ok(x) && ok(y)) return (x + y) / 2;
  if (ok(x)) return x;
  if (ok(y)) return y;
  return Infinity;
}

export function worstPing(id, ids, rtt) {
  let w = 0;
  for (const o of ids) if (o !== id) w = Math.max(w, pairPing(rtt, id, o));
  return w;
}

// ids: 후보(사람) id 목록, currentId: 지금 호스트. 결과: { id, worst, currentWorst, move }
export function pickHost(ids, rtt, currentId, minGainMs = 0) {
  const currentWorst = worstPing(currentId, ids, rtt);
  let best = { id: currentId, worst: currentWorst };
  for (const id of ids) {
    if (id === currentId) continue;
    const w = worstPing(id, ids, rtt);
    if (w < best.worst) best = { id, worst: w };
  }
  const move = best.id !== currentId && Number.isFinite(best.worst) && currentWorst - best.worst >= minGainMs;
  return move ? { id: best.id, worst: best.worst, currentWorst, move } : { id: currentId, worst: currentWorst, currentWorst, move: false };
}
