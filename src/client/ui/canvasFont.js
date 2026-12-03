// 캔버스 글씨 글꼴 (2026-12-03). CSS 글씨는 style.css 토큰을 쓰지만 캔버스는 글꼴 이름을 직접 받아서,
// 같은 토큰 값(--font-display — 언어마다 :lang 이 바꿈)을 읽어 쓴다.
// 닉네임은 화면 언어와 상관없이 아무 글자나 올 수 있어 뒤에 한글·가나·한자 글꼴을 모두 붙인다.

export const displayFamily = () =>
  (typeof document !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim()) || '"Jua", sans-serif';

const NAME_FALLBACK = ['"Jua"', '"M PLUS Rounded 1c Heavy"', '"ZCOOL KuaiLe"']; // 한글 → 일본어 → 중국어

/** 닉네임 글꼴: 화면 언어 글꼴 → 주아(한글) → 일본어 → 중국어 → 기기 글꼴 */
export const nameFont = (px, weight = '') => `${weight}${px}px ${displayFamily()}, ${NAME_FALLBACK.join(', ')}, "Malgun Gothic", sans-serif`;

/** 이 글자들에 필요한 웹폰트 조각을 미리 받는다. FontFaceSet.load 는 글꼴 이름 하나씩만 받아야 조각을 부른다
 *  (목록을 통째로 주면 첫 글꼴만 봄) → 이름마다 따로 */
export function loadNameFonts(px, text) {
  if (typeof document === 'undefined' || !document.fonts?.load) return Promise.resolve([]);
  const fams = [...new Set([...displayFamily().split(','), ...NAME_FALLBACK].map((f) => f.trim()).filter((f) => f && !/^(sans-serif|serif|cursive|system-ui)$/.test(f)))];
  return Promise.allSettled(fams.map((f) => document.fonts.load(`${px}px ${f}`, text))).then((r) => r.flatMap((x) => x.value || []));
}

/** 한 번 그리고 마는 캔버스용: 글꼴 조각이 새로 오면 그때 한 번 다시 그린다 */
export function onFontReady(px, text, redraw) {
  loadNameFonts(px, text).then((list) => list.length && redraw()).catch(() => {});
}
