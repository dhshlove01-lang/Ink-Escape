// 술래 잉크·몬스터 보정 = 인원수 보정(balance.ink.byPlayers / solo) × 맵 보정(balance.ink.byMap).
// 방장(Match → 술래 상태)과 술래 화면 미리보기(TaggerView)가 같은 함수를 써서 미리보기 HP 가 실제와 같다.
// 새 맵 보정은 balance.js ink.byMap 에 한 줄 (없으면 배율 1).

export function inkProfileFor(b, { solo = false, playerCount = 1, mapId = '' } = {}) {
  const base = solo ? b.ink.solo : b.ink.byPlayers[Math.max(1, Math.min(4, playerCount))];
  const map = b.ink.byMap?.[mapId] || {};
  return {
    max: base.max,
    regen: base.regen,
    bossHp: base.bossHp ?? 1,
    monHp: (base.monHp ?? 1) * (map.monHp ?? 1),
    monDmg: (base.monDmg ?? 1) * (map.monDmg ?? 1),
  };
}
