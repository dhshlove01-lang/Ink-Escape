import { el, icon } from './dom.js';
import { url } from '../render/Images.js';
import { faceCanvas } from '../render/AnimalModels.js';
import { CharacterStage } from './CharacterStage.js';
import { TitleFlyover } from './TitleFlyover.js';
import { ROLE, MSG, AI_LEVELS } from '../../shared/protocol.js';
import { BALANCE } from '../../config/balance.js';
import { PLAYABLE_MAP_IDS } from '../../shared/map/maps.js';
import { t, tr, getLang, onLangChange } from '../i18n.js';
import { gfx } from '../render/GraphicsSettings.js';
import { optionsModal, describeRules } from './OptionsView.js';
import { settingsModal } from './SettingsView.js';
import { preloadMap } from '../player/MapPreload.js';
import { presetModal } from './PresetView.js';
import { roomListModal } from './RoomViews.js';
import { PresetStore, PRESET_MAX } from '../state/PresetStore.js';

// 시작 화면 · 로비 · 결과 화면. 화면은 그리기와 버튼만 맡고, 실제 동작은 콜백으로 받는다.

const NAME_KEY = 'adfps.name';
const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
};
const saveName = (n) => {
  try {
    localStorage.setItem(NAME_KEY, n);
  } catch {}
};

const roleLabel = (r) => ({ [ROLE.TAGGER]: t('role.tagger'), [ROLE.PLAYER]: t('role.player'), [ROLE.RANDOM]: t('role.random') })[r] || '—';

const fmtDur = (sec) => t('common.duration', { m: Math.floor(sec / 60), s: String(Math.floor(sec % 60)).padStart(2, '0') });
const fmtNum = (n) => Math.round(n).toLocaleString(getLang()); // 언어 코드(ko·en·zh·ja·es) 그대로 — 스페인어는 1.234 처럼 점

// 언어 고르기는 설정 창(SettingsView) 안으로 옮김 (2026-12-02 사용자 — 예전엔 시작 화면·로비 구석의 국기)

const SUB_COUNT = 5; // strings.js 의 title.sub1 ~ title.sub5

// 가운데 팝업 (배경 클릭·Esc 로 닫힘). hidden 으로 열고 닫는다.
function modalBox({ title, body, actions, onClose, wide = false }) {
  const back = el('div', { class: 'modal-back', hidden: true, onclick: (e) => e.target === back && onClose() },
    el('div', { class: 'modal-card' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      el('h2', { class: 'modal-title' }, title),
      ...body,
      actions,
    ),
  );
  back.addEventListener('keydown', (e) => e.key === 'Escape' && onClose());
  return back;
}

export class TitleView {
  constructor(parent, { onCreate, onJoin, onSolo, rooms = null }) {
    this.cb = { onCreate, onJoin, onSolo };
    this.rooms = rooms; // 방 목록 (src/net/rooms)
    this.root = el('div', { class: 'screen title-screen' });
    this.nameVal = loadName();
    this.statusText = '';
    this.subNo = 1 + Math.floor(Math.random() * SUB_COUNT); // 소개 문구: 들어올 때마다 5개 중 하나 (언어를 바꿔도 같은 번호)
    parent.append(this.root);
    this.fly = new TitleFlyover(this.root); // 뒤에서 맵들을 번갈아 천천히 둘러본다
    this.build();
    this._off = onLangChange(() => this.build());
  }

  build() {
    const { onCreate, onJoin, onSolo } = this.cb;
    const name = el('input', { id: 'name', class: 'title-input', maxlength: 12, placeholder: t('title.nickname'), 'aria-label': t('title.nickname'), value: this.nameVal });
    name.addEventListener('input', () => (this.nameVal = name.value));
    this.status = el('div', { class: 'title-status' }, this.statusText);
    const getName = () => {
      const n = name.value.trim() || t('common.noName');
      saveName(n);
      return n;
    };
    const busy = (b) => this.root.querySelectorAll('button:not(.lang-btn)').forEach((x) => (x.disabled = b));
    const run = async (fn) => {
      busy(true);
      this.status.textContent = this.statusText = t('common.connecting');
      try {
        await fn();
      } catch (e) {
        this.status.textContent = this.statusText = tr(e.message || String(e));
        busy(false);
      }
    };
    // 방 만들기 → 방 이름·공개/비공개 창, 참가하기 → 방 목록 창 (2026-12-02 사용자, ui/RoomViews.js)
    const modal = roomListModal({ rooms: this.rooms, onJoin: (c) => onJoin(c, getName()) });
    const openJoin = () => modal.open();
    // 조작법 → 가운데 팝업 (역할별 칸, ' · ' 로 나눈 줄)
    const closeHelp = () => (help.hidden = true);
    const howtoBlock = (key) => {
      const text = t(key);
      const cut = text.indexOf(':');
      const head = cut > 0 ? text.slice(0, cut) : '';
      const rest = cut > 0 ? text.slice(cut + 1) : text;
      return el('section', { class: 'howto-sec' },
        head && el('h3', {}, head.trim()),
        el('ul', {}, ...rest.split('·').map((x) => el('li', {}, x.trim()))),
      );
    };
    const help = modalBox({
      title: t('title.howto'),
      wide: true,
      onClose: closeHelp,
      body: [howtoBlock('title.howtoPlayer'), howtoBlock('title.howtoTagger'), howtoBlock('title.howtoSolo')],
      actions: el('button', { class: 'btn primary', onclick: closeHelp }, t('common.ok')),
    });
    const options = optionsModal({});
    const settingsOpen = this.settings && !this.settings.hidden; // 설정 창에서 언어를 바꾸면 화면을 다시 그린다 → 창은 열린 채로
    this.settings?._off?.();
    const settings = (this.settings = settingsModal()); // 언어·그래픽·음향 (내 PC)
    if (settingsOpen) queueMicrotask(() => settings.open());
    this.root.replaceChildren(
      this.fly.root,
      el(
        'div',
        { class: 'title-card' },
        url('ui.logo') ? el('h1', { class: 'logo' }, el('img', { src: url('ui.logo'), alt: 'INK ESCAPE' })) : el('h1', {}, 'INK ESCAPE'),
        el('p', { class: 'title-sub' }, t('title.sub' + this.subNo)),
        el('div', { class: 'title-actions' },
          name,
          el('button', { class: 'btn primary', onclick: () => run(() => onCreate(getName())) }, t('title.create')), // 바로 방으로 (비공개·방 이름은 로비 위에서, 2026-12-02 사용자)
          el('button', { class: 'btn primary', onclick: openJoin }, t('title.joinRoom')),
          el('button', { class: 'btn ghost', onclick: () => run(() => onSolo(getName())) }, t('title.solo')),
        ),
        this.status,
        el('div', { class: 'howto-row' },
          el('button', { class: 'howto-btn', onclick: () => {
            help.hidden = false;
            help.querySelector('.btn')?.focus();
          } }, '🎮 ', t('title.howto')),
          el('button', { class: 'howto-btn', onclick: () => settings.open() }, '⚙ ', t('title.settings')),
          // 관리자 옵션(밸런스) 창: 바꾼 값은 내가 만든 방 전원에게 적용 (ui/OptionsView.js)
          el('button', { class: 'howto-btn', onclick: () => options.open() }, '🛠 ', t('title.options')),
        ),
      ),
      modal,
      help,
      settings,
      options,
    );
  }

  dispose() {
    this._off?.();
    this.settings?._off?.();
    this.fly.dispose();
    this.root.remove();
  }
}

// 로비: 3D 대기실(폴가이즈 스타일) + 캐릭터 선택 + READY.
// DOM 은 처음에 한 번만 만들고, 상태가 올 때마다 값만 갱신한다 (3D 화면을 다시 만들지 않기 위해).
export class LobbyView {
  // room: 내가 연 방의 목록 정보 { name, priv } + onRoom(patch) — 방장만 (방 이름·비공개를 로비 위에서 바꿈, 2026-12-02)
  constructor(parent, { conn, me, code, solo, palette, onLeave, room = null, onRoom = null }) {
    this.conn = conn;
    this.room = room;
    this.onRoom = onRoom;
    this.palette = palette;
    this.me = me;
    this.code = code;
    this.solo = solo;
    this.onLeave = onLeave;
    this.state = null;

    const copy = el('button', { class: 'btn small', onclick: async (e) => {
      try {
        await navigator.clipboard.writeText(this.code);
        e.target.textContent = t('common.copied');
      } catch {
        e.target.textContent = this.code;
      }
    } }, t('common.copy'));
    this.copyBtn = copy;

    this.readyCount = el('span', { class: 'lobby-ready-count' }, '');
    this.head = el('header', { class: 'lobby-head' },
      this.solo ? (this.titleEl = el('h2', {}, t('lobby.solo'))) : el('div', { class: 'room-code' }, (this.codeLabel = el('span', {}, t('lobby.roomCode'))), (this.codeEl = el('b', {}, this.code)), copy),
      (this.headRight = el('div', { class: 'lobby-head-right' }, (this.roomCtl = this.roomControls()), (this.settingsBtn = el('button', { class: 'icon-btn set-open', title: t('settings.title'), 'aria-label': t('settings.title'), onclick: () => this.settings.open() }, '⚙')), (this.leaveBtn = el('button', { class: 'btn ghost small', onclick: () => this.onLeave() }, t('common.leave'))))),
    );

    this.stageMount = el('div', { class: 'lobby-stage' });
    this.stageHint = el('div', { class: 'stage-hint' }, '');
    this.memberList = el('div', { class: 'members' });
    this.roleRow = el('div', { class: 'role-btns role-3' });
    this.aiBox = el('div', { class: 'ai-box' }); // 술래 자리가 비면: AI 술래 안내 + 난이도
    this.timeRow = el('div', { class: 'role-btns time-btns' });
    this.prepRow = el('div', { class: 'role-btns time-btns' }); // 술래 준비 시간 (2026-11-30)
    this.mapRow = el('div', { class: 'role-btns map-btns' });
    this.rulesLine = el('div', { class: 'lobby-rules' }); // 방장이 옵션 창에서 바꾼 규칙 (마우스를 올리면 목록)
    this.actionRow = el('div', { class: 'lobby-actions' });
    this.note = el('p', { class: 'muted lobby-note' });
    // 내 프리셋 (2026-12-02 사용자): 8칸 보기·삭제·순서·"시작할 때"(술래면 재소환 칸에 미리) — 누구나 열 수 있다
    this.presets = presetModal({ palette, onChange: () => this.refreshPresetBtn() });
    this.presetBtn = el('button', { class: 'btn small preset-open', onclick: () => this.presets.open() });
    this.refreshPresetBtn();

    this.root = el('div', { class: 'screen lobby-screen' },
      el('div', { class: 'lobby-card' },
        this.head,
        el('div', { class: 'lobby-main' },
          el('div', { class: 'lobby-stage-wrap' }, this.stageMount, this.stageHint),
          // 구역마다 판으로 나눔 (2026-12-02 사용자: 카테고리 구분이 잘 안 됨) — 방장만 바꾸는 구역은 👑 표시, 손님에겐 흐리게
          // 설정 판들만 스크롤, READY 수·시작/READY 버튼은 아래에 늘 보이게 (2026-12-03 사용자 "스크롤 안 내려도 바로 보여야")
          el('aside', { class: 'lobby-side' },
            el('div', { class: 'lobby-side-scroll' },
              this.secMembers = this.section(this.h3Members = el('h3', {}, t('lobby.members')), false, this.memberList),
              this.secRole = this.section(this.h3Role = el('h3', {}, t('lobby.role')), false, this.roleRow),
              this.secBots = this.section(this.h3Bots = el('h3', {}, t('lobby.secBots')), true, this.aiBox),
              this.secMap = this.section(this.h3Map = el('h3', {}, t('lobby.map')), true, this.mapRow),
              this.secRules = this.section(this.h3Rules = el('h3', {}, t('lobby.secRules')), true,
                (this.h3Time = el('h4', {}, t('lobby.time'))), this.timeRow,
                (this.h3Prep = el('h4', {}, t('lobby.prep'))), this.prepRow, this.rulesLine),
              this.presetBtn,
            ),
            el('div', { class: 'lobby-foot' }, this.readyCount, this.actionRow, this.note),
          ),
        ),
      ),
    );
    this.settings = settingsModal(); // ⚙ 버튼: 그래픽·잉크 선·음향 (내 PC) — 로비 판들 위에 뜨게 화면 맨 위(body)에
    document.body.append(this.settings, this.presets);
    parent.append(this.root);
    this.ensureStage();
    this.stageHint.textContent = '';
    // 언어가 바뀌면 고정 글씨 + 상태 다시 그리기
    this._off = onLangChange(() => {
      this.titleEl && (this.titleEl.textContent = t('lobby.solo'));
      this.codeLabel && (this.codeLabel.textContent = t('lobby.roomCode'));
      this.copyBtn.textContent = t('common.copy');
      this.leaveBtn.textContent = t('common.leave');
      this.settingsBtn.title = t('settings.title');
      this.settingsBtn.setAttribute('aria-label', t('settings.title'));
      this.h3Members.textContent = t('lobby.members');
      this.h3Role.textContent = t('lobby.role');
      this.h3Map.textContent = t('lobby.map');
      this.h3Time.textContent = t('lobby.time');
      this.h3Prep.textContent = t('lobby.prep');
      this.h3Bots.textContent = t('lobby.secBots');
      this.h3Rules.textContent = t('lobby.secRules');
      this.refreshPresetBtn();
      if (this.state) this.render(this.state);
    });
  }

  // 방장이 바뀌어 내가 방 목록을 이어받음 / 방 코드가 바뀜 (2026-12-03 방장 넘기기)
  setRoom(room, code = this.code) {
    this.room = room;
    this.code = code;
    if (this.codeEl) this.codeEl.textContent = code;
    const ctl = this.roomControls();
    this.roomCtl?.remove();
    if (ctl) this.headRight?.prepend(ctl);
    this.roomCtl = ctl;
  }

  // 방장: 방 이름 칸 + 🔒 비공개 체크 (⚙ 왼쪽, 2026-12-02 사용자 — 방 만들기 창 대신). 바꾸면 방 목록에 바로 반영
  roomControls() {
    if (!this.room || this.solo) return null;
    const name = el('input', { class: 'room-name-input', maxlength: 24, value: this.room.name, 'aria-label': t('room.name'), title: t('room.name') });
    const commit = () => {
      const v = name.value.trim() || this.room.defaultName;
      name.value = v;
      this.onRoom?.({ name: v });
    };
    name.addEventListener('change', commit);
    name.addEventListener('keydown', (e) => e.key === 'Enter' && name.blur());
    const box = el('input', { type: 'checkbox', checked: !!this.room.priv, onchange: () => this.onRoom?.({ priv: box.checked }) });
    return el('div', { class: 'room-controls' }, name, el('label', { class: 'room-priv', title: t('room.privateHint') }, box, '🔒 ', t('room.private')));
  }

  // 설정 구역 판 하나: 제목(+ 방장만이면 👑 표시) + 내용
  section(h3, ownerOnly, ...kids) {
    return el('section', { class: 'lobby-sec' + (ownerOnly ? ' host-only' : '') },
      el('div', { class: 'lobby-sec-head' }, h3, ownerOnly ? el('span', { class: 'sec-host', title: t('lobby.hostOnly') }, icon('kit.badge_crown', '👑'), el('small', {}, t('lobby.hostOnly'))) : null),
      ...kids);
  }

  refreshPresetBtn() {
    const list = PresetStore.list();
    const picks = list.filter((e) => e.pick).length;
    // (replaceChildren 은 null 을 "null" 글자로 넣는다 — 고른 그림이 없으면 아예 빼기, 2026-12-02 사용자)
    this.presetBtn.replaceChildren(icon('ui.preset_album', '🖼'), t('preset.open', { n: list.length, max: PRESET_MAX }), ...(picks ? [el('span', { class: 'preset-picks' }, icon('ui.preset_pin', '📌'), String(picks))] : []));
  }

  render(state) {
    this.state = state;
    const me = state.members.find((m) => m.id === this.me);
    const owner = state.ownerId === this.me;
    const send = (msg) => this.conn.send(msg);
    const taggerTaken = state.members.some((m) => m.role === ROLE.TAGGER && m.id !== this.me);

    // 참가자: 한 줄에 이름 👑 [역할] … READY · 방장/핑 (얼굴은 뺌 — 2026-12-01 사용자)
    this.memberList.replaceChildren(...state.members.map((m) =>
      el('div', { class: 'member' + (m.id === this.me ? ' me' : '') + (m.ready ? ' ready' : '') },
        el('div', { class: 'm-body' },
          el('b', { class: 'm-name' }, m.name),
          m.id === state.ownerId ? el('span', { class: 'm-crown', title: t('lobby.host') }, icon('kit.badge_crown', '👑')) : null,
          el('span', { class: 'm-role' }, this.solo ? t('role.both') : roleLabel(m.role))),
        m.ready ? el('span', { class: 'm-ready' }, icon('kit.badge_check', ''), 'READY') : null,
        el('span', { class: 'm-ping' }, m.id === state.ownerId ? t('lobby.host') : `${m.ping || 0}ms`),
        // 강퇴 (2026-12-02 사용자): 방장만, 나 말고
        owner && !this.solo && m.id !== this.me
          ? el('button', { class: 'm-kick', title: t('lobby.kick'), 'aria-label': t('lobby.kick'), onclick: () => confirm(t('lobby.kickConfirm', { name: m.name })) && send({ t: MSG.KICK, id: m.id }) }, '✕')
          : null,
      ),
    ));
    // 방장만 바꾸는 구역: 손님에겐 흐리게
    for (const sec of [this.secBots, this.secMap, this.secRules]) sec.classList.toggle('locked', !owner);
    this.secBots.hidden = this.solo;

    // 캐릭터는 고르지 않는다 (2026-12-01 사용자): 플레이어는 들어올 때 무작위 토끼 색(1P 빨강·2P 노랑·3P 초록·4P 파랑), 술래는 악마.
    //  그래서 캐릭터 고르는 칸·참가자 얼굴을 뺐다 — 내 캐릭터는 왼쪽 단상에 보인다

    // 역할
    this.roleRow.replaceChildren(
      ...(this.solo
        ? []
        : [
            el('button', { class: 'btn' + (me?.role === ROLE.TAGGER ? ' on' : ''), disabled: taggerTaken, onclick: () => send({ t: MSG.PICK_ROLE, role: ROLE.TAGGER }) }, t('role.tagger')),
            el('button', { class: 'btn' + (me?.role === ROLE.PLAYER ? ' on' : ''), onclick: () => send({ t: MSG.PICK_ROLE, role: ROLE.PLAYER }) }, t('role.player')),
            el('button', { class: 'btn' + (me?.role === ROLE.RANDOM ? ' on' : ''), onclick: () => send({ t: MSG.PICK_ROLE, role: ROLE.RANDOM }) }, t('role.random')),
          ]),
    );

    // AI (2026-11-29): 봇 플레이어 수(방장) + 술래 자리가 비면 AI 술래 안내 + AI 난이도(AI 술래·봇 같이, 방장)
    const ai = !this.solo && state.aiTagger;
    const bots = this.solo ? 0 : state.settings.bots || 0;
    this.aiBox.hidden = this.solo;
    const lvBtn = (lv) => el('button', { class: 'btn small' + ((state.settings.aiLevel || 'normal') === lv ? ' on' : ''), disabled: !owner, onclick: () => send({ t: MSG.SETTINGS, aiLevel: lv }) }, t('ai.level.' + lv));
    const botBtn = (n) => el('button', { class: 'btn small' + (bots === n ? ' on' : ''), disabled: !owner, onclick: () => send({ t: MSG.SETTINGS, bots: n }) }, String(n));
    this.aiBox.replaceChildren(...(this.solo
      ? []
      : [
          el('div', { class: 'role-btns time-btns bot-btns' }, ...[0, 1, 2, 3].map(botBtn)),
          ai || bots ? el('p', { class: 'muted' }, t('lobby.aiLevel')) : null,
          ai || bots ? el('div', { class: 'role-btns time-btns' }, ...AI_LEVELS.map(lvBtn)) : null,
        ].filter(Boolean)));

    // 맵 고르기 (방장만) — 고른 맵은 로비 대기실 배경과 이번 판 전장에 같이 적용
    this.mapRow.replaceChildren(...PLAYABLE_MAP_IDS.map((id) =>
      el('button', {
        class: 'btn small' + ((state.settings.mapId || 'palace') === id ? ' on' : ''),
        disabled: !owner,
        onclick: () => send({ t: MSG.SETTINGS, mapId: id }),
      }, t('map.' + id))));

    // 경기 시간
    this.timeRow.replaceChildren(...[[180, t('lobby.min3')], [300, t('lobby.min5')], [600, t('lobby.min10')]].map(([sec, label]) =>
      el('button', { class: 'btn small' + (state.settings.matchSeconds === sec ? ' on' : ''), disabled: !owner, onclick: () => send({ t: MSG.SETTINGS, matchSeconds: sec }) }, label)));

    // 술래 준비 시간 (방장만, 혼자 테스트는 없음)
    this.h3Prep.hidden = this.prepRow.hidden = this.solo;
    this.prepRow.replaceChildren(...BALANCE.match.prepChoices.map((sec) =>
      el('button', { class: 'btn small' + ((state.settings.prepSeconds ?? BALANCE.match.prepSec) === sec ? ' on' : ''), disabled: !owner, onclick: () => send({ t: MSG.SETTINGS, prepSeconds: sec }) }, t('lobby.prepSec', { n: sec }))));

    // 이 방 규칙 (방장 옵션)
    const rl = describeRules(state.rules);
    this.rulesLine.textContent = rl.length ? t('lobby.rules', { n: rl.length }) : ''; // 기본 규칙이면 아무것도 (2026-12-02)
    this.rulesLine.title = rl.join('\n');
    this.rulesLine.classList.toggle('custom', rl.length > 0);

    // READY / 시작
    const others = state.members.filter((m) => m.id !== state.ownerId);
    const readyN = others.filter((m) => m.ready).length;
    this.readyCount.textContent = this.solo || !others.length ? '' : t('lobby.readyCount', { n: readyN, total: others.length });
    this.readyCount.classList.toggle('all', !!others.length && readyN === others.length);

    if (this.solo) {
      this.actionRow.replaceChildren(el('button', { class: 'btn primary big', onclick: () => send({ t: MSG.START }) }, t('lobby.start')));
      this.note.textContent = '';
    } else if (owner) {
      const allReady = readyN === others.length && (others.length > 0 || !!state.aiTagger || bots > 0); // 혼자 + AI 술래·봇이면 바로 시작
      this.actionRow.replaceChildren(
        el('button', { class: 'btn primary big' + (allReady ? ' glow' : ''), disabled: !allReady, onclick: () => send({ t: MSG.START }) }, allReady ? t('lobby.start') : t('lobby.startWaiting')), // 모두 READY 전엔 못 누름 (12-03)
      );
      this.note.textContent = allReady ? '' : t('lobby.waitReady');
    } else {
      this.actionRow.replaceChildren(
        el('button', { class: 'btn big ready-btn' + (me?.ready ? ' on' : ''), onclick: () => send({ t: MSG.READY, ready: !me?.ready }) }, me?.ready ? 'READY ✓' : 'READY'),
      );
      this.note.textContent = '';
    }

    // 3D 대기실: 배경은 이번 판 맵의 테마, 로비에 있는 사람들이 각자 단상 위에 선다
    const stage = this.ensureStage();
    stage.setTheme(state.settings.mapId || 'palace');
    preloadMap(state.settings.mapId || 'palace'); // 이번 판 맵 소품을 미리 받아 둔다 (준비 시간에 늦게 뜨지 않게)
    stage.setCharacters(
      state.members.map((m) => ({ id: m.id, kind: m.animal, name: m.name, ready: m.ready, role: m.role })),
      { me: this.me, ownerId: state.ownerId, solo: this.solo },
    );
    this.stageHint.textContent = this.solo ? '' : t('lobby.stageWaiting', { n: state.members.length });
  }

  // 3D 대기실 무대. 경기 중에는 없애 두고(WebGL 컨텍스트·텍스처·그림자 지도를 비움) 로비로 돌아오면 다시 만든다
  ensureStage() {
    if (!this.stage) this.stage = new CharacterStage(this.stageMount, { mode: 'lobby' });
    return this.stage;
  }

  // 경기·결과 화면으로 갈 때: 3D 무대는 버리고 DOM 만 떼어 둔다 (로비 상태·구독은 살려 둠, 2026-11-30 성능 — 예전엔 멈추기만)
  dispose() {
    this.stage?.dispose();
    this.stage = null;
    if (this.settings) this.settings.hidden = true; // 경기가 시작되면 열려 있던 설정 창도 닫는다
    if (this.presets) this.presets.hidden = true;
    this.root.remove();
  }

  // 로비 화면을 완전히 버릴 때 언어 구독도 끊는다
  _unsub() {
    this._off?.();
    this.settings?._off?.();
    this.settings?.remove();
    this.presets?.remove();
  }

  pause() {
    this.stage?.pause();
  }

  resume() {
    const stage = this.ensureStage();
    stage.play();
    stage.resize();
  }

  // 로비를 아주 버릴 때 (WebGL 자원까지 정리)
  destroy() {
    this._unsub();
    this.stage?.dispose();
    this.stage = null;
    this.root.remove();
  }
}

// 결과: 가운데 단상의 3D 캐릭터 + 왼쪽 플레이 요약 뱃지 + 오른쪽 점수 정산.
export class ResultView {
  // likes: 술래 그림 좋아요 칸 (App.likeStrip 이 만든 요소, 없으면 null)
  // mapId: 방금 끝난 판의 맵 — 결과 무대 배경도 그 맵 테마로 (2026-11-30: 미술실 판인데 궁전 배경이 나왔다)
  constructor(parent, { result, me, onBack, disconnected = false, likes = null, mapId = 'palace' }) {
    const youTagger = result.tagger.id === me;
    const draw = !result.winner;
    const won = !draw && (result.winner === 'tagger') === youTagger;
    const mine = youTagger ? result.tagger : result.players.find((p) => p.id === me) || result.players[0];
    const myAnimal = mine?.animal || 'shiba';
    const badge = draw ? { text: 'DRAW', color: '#ffb340' } : won ? { text: 'WIN', color: '#5ee39a' } : { text: 'LOSE', color: '#ff4a5e' };

    this.stageMount = el('div', { class: 'result-stage' });

    const badges = (result.badges || []).map((b) => el('div', { class: 'badge' },
      faceCanvas(b.animal, 34),
      el('div', { class: 'badge-body' }, el('b', {}, tr(b.label)), el('span', {}, b.playerName)),
      el('em', {}, tr(b.value)),
    ));

    const score = mine?.score;
    const scoreCard = el('div', { class: 'score-card' },
      ...(score?.items || []).map((it) => el('div', { class: 'score-row' },
        el('span', { class: 's-label' }, tr(it.label)),
        el('span', { class: 's-detail' }, tr(it.detail)),
        el('b', { class: 's-points' }, fmtNum(it.points)),
      )),
      el('div', { class: 'score-total' }, el('span', {}, t('result.total')), el('b', {}, fmtNum(score?.total || 0))),
    );

    const entries = [
      ...result.players.map((p) => ({ id: p.id, name: p.name, animal: p.animal, total: p.score?.total || 0, tagger: false })),
      { id: result.tagger.id, name: result.tagger.name, animal: result.tagger.animal || 'devil', total: result.tagger.score?.total || 0, tagger: true },
    ].sort((a, b) => b.total - a.total);

    const ranking = el('div', { class: 'rank-list' }, ...entries.map((e, i) =>
      el('div', { class: 'rank-row' + (e.id === me ? ' me' : '') },
        el('span', { class: 'rank-no' }, String(i + 1)),
        faceCanvas(e.animal, 28),
        el('span', { class: 'rank-name' }, e.name, e.tagger ? ' 👁' : ''),
        el('b', { class: 'rank-total' }, fmtNum(e.total)),
      )));

    this.root = el('div', { class: 'screen result-screen ' + (draw ? 'draw' : won ? 'win' : 'lose') },
      this.stageMount,
      el('div', { class: 'result-overlay' },
        el('div', { class: 'result-top' },
          el('div', { class: 'result-who' }, draw ? t('result.stopped') : result.winner === 'tagger' ? t('result.taggerWin') : t('result.playersWin')),
          el('h2', {}, draw ? t('result.draw') : won ? t('result.won') : t('result.lost')),
          el('p', { class: 'result-reason' }, tr(result.reason), ' · ', fmtDur(result.time)),
        ),
        el('section', { class: 'result-panel result-left' },
          el('h3', {}, t('result.summary')),
          badges.length ? el('div', { class: 'badges' }, ...badges) : el('p', { class: 'muted' }, t('result.noBadges')),
        ),
        el('section', { class: 'result-panel result-right' },
          el('h3', {}, youTagger ? t('result.taggerScore') : t('result.myScore'), el('span', { class: 'who' }, mine?.name || '')),
          scoreCard,
          el('h3', {}, t('result.allScores')),
          ranking,
        ),
        el('div', { class: 'result-bottom' },
          likes,
          el('button', { class: 'btn primary big', onclick: onBack }, disconnected ? t('result.toTitle') : t('result.toLobby')),
        ),
      ),
    );
    parent.append(this.root);

    this.stage = new CharacterStage(this.stageMount, { mode: 'result', mapId });
    this.stage.setCharacters(
      [{ id: me || 'me', kind: myAnimal, name: mine?.name || t('common.me'), role: youTagger ? ROLE.TAGGER : ROLE.PLAYER, badge }],
      { me: me || 'me' },
    );
  }

  dispose() {
    this.stage?.dispose();
    this.root.remove();
  }
}
