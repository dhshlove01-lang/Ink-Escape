import { el } from './dom.js';

// 시간 옆 가로로 긴 타이머 바 (2026-12-02 사용자 — 그림: assets/ui/timer, tools/process_timer_art.py).
// 남은 시간 비율만큼 채움 막대를 오른쪽부터 깎는다(clip-path — 크레용 결이 찌그러지지 않게). 1분 아래면 깜빡임.
// 그림이 없으면 style.css 의 기본 막대 모양. 1인칭 HUD·술래 화면이 같이 쓴다.
export function timeBar() {
  const fill = el('i', { class: 'time-fill' });
  const root = el('div', { class: 'time-bar', 'aria-hidden': 'true' }, el('span', { class: 'time-track' }, fill));
  let last = -1;
  return {
    root,
    /** frac 0~1 (남은 비율), warn: 1분 아래 */
    set(frac, warn = false) {
      const f = Math.round(Math.max(0, Math.min(1, frac)) * 400) / 400;
      if (f !== last) {
        last = f;
        fill.style.clipPath = `inset(0 ${((1 - f) * 100).toFixed(2)}% 0 0)`;
      }
      root.classList.toggle('warn', warn);
    },
  };
}
