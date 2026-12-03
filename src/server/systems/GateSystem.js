import { PSTATE } from '../../shared/protocol.js';
import { gateWait } from '../../shared/gates.js';

// 레버 문 (2026-12-03 사용자, 미로): 플레이어가 레버를 당기면(MSG.LEVER) 문이 닫히고, 다시 당기면 열린다.
//  닫힌 문은 맵 판정(map.solid)이 벽으로 봐서 플레이어·몬스터·보스·총알·시야가 모두 막힌다. 길찾기는 다음 갱신(0.4초)에 돌아간다.
//  닫은 뒤 reopenLockSec, 연 뒤 recloseLockSec 동안은 못 당긴다 (balance.gate). 상태는 스냅샷 gt 로 모두에게.
export class GateSystem {
  constructor(map) {
    this.state = map.gates.map(() => ({ closed: false, readyAt: 0 }));
    map.gates.forEach((_, i) => map.setGate(i, false));
  }

  update() {}

  pull(m, p, i) {
    const g = m.map.gates[i], s = this.state[i];
    if (!g || !p || p.state !== PSTATE.ALIVE || p.afk) return false;
    if (gateWait(s, m.time) > 0) return false;
    if (!g.levers.some((l) => Math.hypot(l.x - p.x, l.z - p.z) <= m.b.gate.reach + 0.5)) return false; // 0.5 = 보내는 위치 지연 여유
    s.closed = !s.closed;
    s.readyAt = m.time + (s.closed ? m.b.gate.reopenLockSec : m.b.gate.recloseLockSec);
    m.map.setGate(i, s.closed);
    return true;
  }

  // 스냅샷: [닫힘 1/0, 다시 당길 수 있을 때까지 초]
  snapshot(m) {
    return this.state.map((s) => [s.closed ? 1 : 0, Math.round(gateWait(s, m.time) * 10) / 10]);
  }
}
