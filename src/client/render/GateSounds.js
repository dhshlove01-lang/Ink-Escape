import { GATE_SFX } from '../../config/sfx.js';

// 레버 문 소리 (2026-12-03): 스냅샷의 문 상태(gt)가 바뀌면 그 문 자리에서 쿵(닫힘)·끼익(열림) + 레버 딸깍
export class GateSounds {
  constructor({ session, sfx }) {
    this.prev = null;
    session.on('snap', () => {
      const gt = session.latest?.gt;
      if (!gt) return;
      if (this.prev) gt.forEach(([c], i) => {
        if (c === this.prev[i]) return;
        const g = session.map.gates[i];
        sfx?.play(c ? GATE_SFX.close : GATE_SFX.open, { x: g.center.x, z: g.center.z });
        for (const l of g.levers) sfx?.play(GATE_SFX.lever, { x: l.x, z: l.z });
      });
      this.prev = gt.map(([c]) => c);
    });
  }
}
