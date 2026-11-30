// 소리 크기 (2026-11-30 사용자: 설정 창에 음향 조절). 효과음·배경음악 따로 0~1, 이 브라우저에 기억.
// Sfx·Music 은 여기 값을 곱해서 쓰고, 바뀌면 onChange 로 바로 반영한다.

const KEY = 'inkEscape.audio';
const listeners = new Set();
const vol = { sfx: 1, music: 1 };
try {
  const v = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k of Object.keys(vol)) if (typeof v[k] === 'number') vol[k] = Math.min(1, Math.max(0, v[k]));
} catch {}

export const audioSettings = {
  get sfx() {
    return vol.sfx;
  },
  get music() {
    return vol.music;
  },
  /** kind: 'sfx' | 'music', v: 0~1 */
  set(kind, v) {
    if (!(kind in vol)) return;
    vol[kind] = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(KEY, JSON.stringify(vol));
    } catch {}
    for (const f of listeners) f();
  },
  onChange(f) {
    listeners.add(f);
    return () => listeners.delete(f);
  },
};
