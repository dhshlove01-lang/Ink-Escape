import { el } from './dom.js';
import { t, onLangChange, getLang, setLang, LANGS } from '../i18n.js';
import { flagIcon } from './flags.js';
import { gfx } from '../render/GraphicsSettings.js';
import { audioSettings } from '../render/AudioSettings.js';

// 설정 창 (2026-11-30 사용자: 그래픽·잉크 선·음향을 한 곳에 모아 옵션 버튼 옆 설정 창으로).
// 2026-12-02 사용자: 잉크 선 줄은 뺌(늘 꺼짐) · 언어 고르기(예전엔 화면 구석 국기)를 이 창 맨 위로.
// 내 PC 에만 적용되는 것들 — 방 전체 규칙(밸런스)은 관리자 옵션(OptionsView). 바꾸는 즉시 적용·저장된다.
// 돌려주는 요소의 open() 으로 연다. 화면을 닫을 때 _off() 를 부른다.

export function settingsModal() {
  const card = el('div', { class: 'modal-card set-card', role: 'dialog', 'aria-modal': 'true' });
  const close = () => (back.hidden = true);
  const back = el('div', { class: 'modal-back', hidden: true, onclick: (e) => e.target === back && close() }, card);
  back.addEventListener('keydown', (e) => e.key === 'Escape' && close());

  // 버튼 묶음 한 줄 (지금 값이 켜진 버튼)
  const choice = (label, items, now, pick) =>
    el('div', { class: 'set-row' },
      el('span', { class: 'set-label' }, label),
      el('div', { class: 'lang-picker set-choice', role: 'group', 'aria-label': label },
        ...items.map(([key, text]) => el('button', { class: 'lang-btn' + (key === now ? ' on' : ''), 'aria-pressed': key === now ? 'true' : 'false', onclick: () => pick(key) }, text)),
      ),
    );

  // 소리 크기 한 줄 (0~100, 움직이는 동안 바로 들린다)
  const slider = (label, kind) => {
    const num = el('span', { class: 'set-num' }, String(Math.round(audioSettings[kind] * 100)));
    const input = el('input', { class: 'set-range', type: 'range', min: 0, max: 100, step: 5, value: Math.round(audioSettings[kind] * 100), 'aria-label': label });
    input.addEventListener('input', () => {
      num.textContent = input.value;
      audioSettings.set(kind, input.value / 100);
    });
    return el('label', { class: 'set-row' }, el('span', { class: 'set-label' }, label), input, num);
  };

  const draw = () => {
    card.setAttribute('aria-label', t('settings.title'));
    card.replaceChildren(
      el('h2', { class: 'modal-title' }, t('settings.title')),
      el('h3', { class: 'set-sec' }, t('common.language')),
      choice(t('common.language'), LANGS.map((l) => [l.code, el('span', { class: 'set-lang' }, flagIcon(l.code), l.label)]), getLang(), (code) => setLang(code)),
      el('h3', { class: 'set-sec' }, t('settings.secGraphics')),
      choice(t('gfx.label'), gfx.levels.map((lv) => [lv, t('gfx.' + lv)]), gfx.level, (lv) => gfx.set(lv)),
      el('p', { class: 'set-hint' }, t('gfx.hint')),
      el('h3', { class: 'set-sec' }, t('settings.secSound')),
      slider(t('settings.sfx'), 'sfx'),
      slider(t('settings.music'), 'music'),
      el('div', { class: 'modal-actions' }, el('button', { class: 'btn primary', onclick: close }, t('settings.done'))),
    );
  };
  draw();
  const offA = onLangChange(draw), offB = gfx.onChange(draw);
  back._off = () => (offA(), offB());
  back.open = () => {
    back.hidden = false;
    back.querySelector('.btn')?.focus();
  };
  return back;
}
