import { EV, PSTATE } from '../../shared/protocol.js';

// 경험치·레벨업 (2026-11-30 사용자): 몬스터를 잡으면 최대 HP 에 비례한 경험치를,
// 그 몬스터 최대 HP 의 balance.xp.minShare 이상 피해를 넣은 플레이어끼리 인원수만큼 똑같이 나눈다 (막타 상관없음).
// 누적 경험치가 balance.xp.levels 를 넘을 때마다 레벨업 → 증강 카드 1번 (카드 고르기는 SupplySystem.offer 가 맡는다).
// Match 가 피해(onDamage)·처치(onKill)를 알려 주고, update 는 밀린 카드(앞 카드를 고르는 중에 또 오른 레벨)를 차례로 보낸다.

export class XpSystem {
  // 몬스터가 받은 피해를 사람별로 쌓는다 (남은 HP 를 넘는 피해는 세지 않음)
  onDamage(mon, by, amount) {
    if (!by || amount <= 0) return;
    if (!mon.dmgBy) mon.dmgBy = new Map();
    mon.dmgBy.set(by, (mon.dmgBy.get(by) || 0) + amount);
  }

  onKill(m, mon) {
    const x = m.b.xp;
    const need = mon.maxHp * x.minShare;
    const share = [...(mon.dmgBy || [])].filter(([id, d]) => d >= need && m.players.has(id)).map(([id]) => m.players.get(id));
    if (!share.length) return;
    const baseHp = mon.maxHp / (m.tagger.monHp || 1);
    const k = x.byPlayers?.[Math.min(4, m.players.size)] ?? 1; // 인원수 보정
    const each = (baseHp * x.perHp * k) / share.length;
    for (const p of share) this.give(m, p, each);
  }

  give(m, p, amount) {
    const levels = m.b.xp.levels;
    p.xp += amount;
    while (p.level < levels.length && p.xp >= levels[p.level]) {
      p.level++;
      p.cardsDue++;
      m.emit(EV.LEVEL, { id: p.id, level: p.level });
    }
  }

  // 레벨업 카드: 앞 카드를 고르는 중이 아니면 바로 (죽어 있어도 받는다 — 살아나면 쓰게)
  update(m) {
    for (const p of m.players.values()) {
      if (!p.cardsDue || p.state === PSTATE.OUT || m.offers.has('player:' + p.id)) continue;
      p.cardsDue--;
      m.supply.offer(m, 'player', p.id);
    }
  }

  // 화면용: 지금 레벨 안에서 다음 레벨까지 얼마나 왔나 (0~1, 최대 레벨이면 1)
  static progress(b, p) {
    const lv = b.xp.levels;
    if (p.level >= lv.length) return 1;
    const from = p.level ? lv[p.level - 1] : 0;
    return Math.max(0, Math.min(1, (p.xp - from) / (lv[p.level] - from)));
  }
}
