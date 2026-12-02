import { el, toast, icon } from './dom.js';
import { t } from '../i18n.js';
import { buildCutout } from '../render/PaperCutout.js';
import { PresetStore, PRESET_MAX, PICK_MAX } from '../state/PresetStore.js';

// "내 프리셋" 창 (2026-12-02 사용자): 8칸 — 그림 보기 · 순서 바꾸기(◀ ▶) · 삭제 · "시작할 때"(최대 PICK_MAX 장 → 재소환 칸).
// 저장소는 PresetStore 만 안다 (Steam 때 서버 저장으로 바꿔도 이 창은 그대로).

export function presetModal({ palette, onChange } = {}) {
  const grid = el('div', { class: 'preset-grid' });
  const count = el('span', { class: 'preset-count' });

  function render() {
    const list = PresetStore.list();
    const picks = list.filter((e) => e.pick).length;
    count.textContent = t('preset.picked', { n: picks, max: PICK_MAX });
    const cells = [];
    for (let i = 0; i < PRESET_MAX; i++) {
      const e = list[i];
      if (!e) {
        cells.push(el('div', { class: 'preset-cell empty' }, el('span', { class: 'preset-no' }, String(i + 1)), t('preset.empty')));
        continue;
      }
      const thumb = buildCutout(e.strokes, palette, { outline: 8 }).canvas;
      thumb.classList.add('preset-thumb');
      // 칸을 누르면 "시작할 때" 고르기·풀기 (최대 PICK_MAX), 오른쪽 위 ✕ 로 삭제 (2026-12-02 사용자: 체크박스·◀▶🗑 줄 없앰)
      const toggle = () => {
        if (!PresetStore.togglePick(i)) toast(t('preset.pickMax', { n: PICK_MAX }), 'warn');
        render();
        onChange?.();
      };
      const del = (ev) => {
        ev.stopPropagation();
        if (!confirm(t('preset.confirmDelete'))) return;
        PresetStore.remove(i);
        render();
        onChange?.();
      };
      cells.push(el('div', { class: 'preset-cell pickable' + (e.pick ? ' picked' : ''), role: 'button', tabindex: 0, 'aria-pressed': e.pick ? 'true' : 'false', title: t('preset.pickTitle'), onclick: toggle, onkeydown: (ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), toggle()) },
        el('span', { class: 'preset-no' }, String(i + 1)),
        el('button', { class: 'preset-x', title: t('preset.delete'), 'aria-label': t('preset.delete'), onclick: del }, '✕'),
        thumb,
        e.pick ? el('span', { class: 'preset-picked' }, icon('ui.preset_pin', '📌'), t('preset.pick')) : null,
      ));
    }
    grid.replaceChildren(...cells);
    empty.hidden = list.length > 0;
  }

  const empty = el('p', { class: 'muted preset-emptyall' }, t('preset.emptyAll'));
  const close = () => {
    back.hidden = true;
  };
  const back = el('div', { class: 'modal-back', hidden: true, onclick: (e) => e.target === back && close() },
    el('div', { class: 'modal-card wide preset-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('preset.title') },
      el('h2', { class: 'modal-title' }, t('preset.title')),
      el('p', { class: 'opt-hint' }, t('preset.hint', { pick: PICK_MAX })),
      empty,
      grid,
      el('div', { class: 'modal-actions' },
        count,
        el('button', { class: 'btn primary', onclick: close }, t('common.close'))),
    ),
  );
  back.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  back.open = () => {
    render();
    back.hidden = false;
  };
  return back;
}

// 결과 화면 그림 카드에 다는 작은 "+ 프리셋" 버튼 (술래 본인 그림)
export function presetSaveButton(strokes) {
  const b = el('button', { class: 'preset-save', title: t('preset.saveTitle') }, icon('ui.preset_ribbon', '+'), t('preset.save'));
  const done = () => {
    b.disabled = true;
    b.replaceChildren('✓ ' + t('preset.saved'));
  };
  if (PresetStore.has(strokes)) done();
  b.onclick = () => {
    const r = PresetStore.add(strokes);
    if (r === 'ok') return done(), toast(t('preset.savedToast'));
    if (r === 'dup') return done();
    toast(r === 'full' ? t('preset.full', { max: PRESET_MAX }) : t('preset.fail'), 'warn');
  };
  return b;
}
