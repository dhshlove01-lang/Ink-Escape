import { TICK_LAST_SEC } from '../../config/sfx.js';

// 남은 시간 마지막 몇 초 '똑딱' (2026-12-03 사용자: 파일은 있는데 안 쓰던 tick.wav 연결).
// 준비 시간 끝 TICK_LAST_SEC.prep 초, 판(또는 문 열린 뒤 탈출 시간) 끝 TICK_LAST_SEC.match 초 — 1초에 한 번.
// 판마다 하나 (App.startMatch). 술래·플레이어 화면이 둘 다 있어도(혼자 시험) 한 번만 울린다. 세션이 끝나면 듣기도 같이 끝난다.
export class CountdownTick {
  constructor({ session, sfx }) {
    this.last = null;
    session.on('snap', () => {
      const s = session.latest;
      if (!s) return;
      const [sec, lim] = s.prep > 0 ? [Math.ceil(s.prep), TICK_LAST_SEC.prep] : [Math.ceil(s.left), TICK_LAST_SEC.match];
      if (sec >= 1 && sec <= lim && sec !== this.last) sfx?.play('tick');
      this.last = sec;
    });
  }
}
