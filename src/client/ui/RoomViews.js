import { el, toast } from './dom.js';
import { t, tr } from '../i18n.js';

// 방 만들기 창 · 참가하기(방 목록) 창 (2026-12-02 사용자):
//   방 만들기: 방 이름(비우면 '○○의 방') + 공개/비공개
//   참가하기: 모든 방 — 대기 중 최신순 → 게임 중(회색·맨 아래), 비공개는 맨 왼쪽 자물쇠(누르면 방 코드 입력), 새로고침·빠른 참가, 아래에 코드로 들어가기
// 저장소는 RoomDirectory(src/net/rooms) 만 안다.

const MAP_KEYS = { palace: 'map.palace', maze: 'map.maze', artroom: 'map.artroom' };

function shell(title, onClose, ...children) {
  const back = el('div', { class: 'modal-back', hidden: true, onclick: (e) => e.target === back && onClose() },
    el('div', { class: 'modal-card room-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('h2', { class: 'modal-title' }, title), ...children));
  back.addEventListener('keydown', (e) => e.key === 'Escape' && onClose());
  return back;
}

/** 방 만들기 창. onCreate({ roomName, priv }) 는 Promise (실패하면 창에 글씨) */
export function createRoomModal({ nick, onCreate }) {
  let priv = false;
  const name = el('input', { class: 'title-input', maxlength: 24, 'aria-label': t('room.name'), autocomplete: 'off' });
  const status = el('div', { class: 'title-status' });
  const hint = el('p', { class: 'room-hint' });
  const pub = el('button', { class: 'lang-btn', onclick: () => setPriv(false) }, '🌐 ', t('room.public'));
  const pri = el('button', { class: 'lang-btn', onclick: () => setPriv(true) }, '🔒 ', t('room.private'));
  const setPriv = (v) => {
    priv = v;
    pub.classList.toggle('on', !v);
    pri.classList.toggle('on', v);
    hint.textContent = t(v ? 'room.privateHint' : 'room.publicHint');
  };
  setPriv(false);
  const close = () => ((back.hidden = true), (status.textContent = ''));
  const go = async () => {
    const btns = back.querySelectorAll('button');
    btns.forEach((b) => (b.disabled = true));
    status.textContent = t('common.connecting');
    try {
      await onCreate({ roomName: name.value.trim(), priv });
    } catch (e) {
      status.textContent = tr(e.message || String(e));
      btns.forEach((b) => (b.disabled = false));
    }
  };
  name.addEventListener('keydown', (e) => e.key === 'Enter' && go());
  const back = shell(t('room.createTitle'), close,
    el('label', { class: 'room-label' }, t('room.name')), name,
    el('div', { class: 'lang-picker set-choice room-vis', role: 'group' }, pub, pri),
    hint, status,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn ghost', onclick: close }, t('common.cancel')),
      el('button', { class: 'btn primary', onclick: go }, t('room.create'))));
  back.open = () => {
    name.placeholder = t('room.defaultName', { name: nick() });
    back.hidden = false;
    name.focus();
  };
  return back;
}

/** 참가하기 창 (방 목록). onJoin(code) 는 Promise */
export function roomListModal({ rooms, onJoin }) {
  const list = el('div', { class: 'room-list', role: 'list' });
  const status = el('div', { class: 'title-status' });
  const code = el('input', { class: 'title-input code-input', maxlength: 5, placeholder: t('title.roomCode'), 'aria-label': t('title.roomCode'), autocomplete: 'off', spellcheck: 'false' });
  const codeHint = el('p', { class: 'room-hint' }, t('room.codeLabel'));
  let shown = [];
  const close = () => ((back.hidden = true), (status.textContent = ''));
  const busy = (b) => back.querySelectorAll('button, input').forEach((x) => (x.disabled = b));

  const join = async (c, room = null) => {
    busy(true);
    status.textContent = t('common.connecting');
    try {
      await onJoin(c);
    } catch (e) {
      busy(false);
      // 목록에 있던 방이 안 열림 = 방장이 나갔는데 지우지 못한 방 → 목록에서 지운다 (사용자 12-02)
      if (room && /peerUnavailable|timeout/.test(e.message || '')) {
        status.textContent = t('room.gone');
        rooms.forget(room.id).catch(() => {}).finally(refresh);
      } else status.textContent = tr(e.message || String(e));
    }
  };
  const joinCode = () => join(code.value.trim().toUpperCase());
  code.addEventListener('keydown', (e) => e.key === 'Enter' && joinCode());

  const row = (r) => {
    const full = r.count >= r.max;
    const off = r.playing || full;
    return el('button', {
      class: 'room-row' + (r.playing ? ' playing' : '') + (r.priv ? ' priv' : ''),
      role: 'listitem',
      disabled: off,
      title: r.playing ? t('room.playing') : full ? t('room.full') : '',
      onclick: () => {
        if (!r.priv) return join(r.code, r);
        codeHint.textContent = t('room.privPrompt', { name: r.name });
        codeHint.classList.add('ask');
        code.value = '';
        code.focus();
      },
    },
      el('span', { class: 'room-lock' }, r.priv ? '🔒' : ''),
      el('span', { class: 'room-name' }, el('b', {}, r.name), el('small', {}, r.host)),
      el('span', { class: 'room-map' }, MAP_KEYS[r.map] ? t(MAP_KEYS[r.map]) : r.map),
      el('span', { class: 'room-count' }, `${r.count}/${r.max}`),
      el('span', { class: 'room-state' }, r.playing ? t('room.playing') : full ? t('room.full') : t('room.waiting')));
  };

  async function refresh() {
    if (!rooms?.available) {
      list.replaceChildren(el('p', { class: 'room-empty' }, t('room.loadFail')));
      return;
    }
    list.replaceChildren(el('p', { class: 'room-empty' }, t('room.loading')));
    try {
      shown = await rooms.list();
      list.replaceChildren(...(shown.length ? shown.map(row) : [el('p', { class: 'room-empty' }, t('room.empty'))]));
    } catch {
      list.replaceChildren(el('p', { class: 'room-empty' }, t('room.loadFail')));
    }
  }
  const quick = () => {
    const r = shown.find((x) => !x.priv && !x.playing && x.count < x.max);
    if (!r) return toast(t('room.quickNone'), 'warn');
    join(r.code, r);
  };

  const back = shell(t('room.listTitle'), close,
    el('div', { class: 'room-tools' },
      el('button', { class: 'btn small', onclick: refresh }, '⟳ ', t('room.refresh')),
      el('button', { class: 'btn small primary', onclick: quick }, '⚡ ', t('room.quick'))),
    list,
    codeHint,
    el('div', { class: 'room-code-row' }, code, el('button', { class: 'btn primary', onclick: joinCode }, t('title.join'))),
    status,
    el('div', { class: 'modal-actions' }, el('button', { class: 'btn ghost', onclick: close }, t('common.cancel'))));
  back.open = () => {
    back.hidden = false;
    codeHint.textContent = t('room.codeLabel');
    codeHint.classList.remove('ask');
    refresh();
  };
  return back;
}
