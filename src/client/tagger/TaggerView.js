import { PartThumb, PART_COLORS } from './PartThumb.js';
import { DrawingStore } from '../state/DrawingStore.js';
import { PresetStore } from '../state/PresetStore.js';
import { timeBar } from '../ui/TimeBar.js';
import { el, fmtTime, Banner, toast, icon } from '../ui/dom.js';
import { MSG, EV, PSTATE, playerColor } from '../../shared/protocol.js';
import { DrawingPad, BRUSHES } from './DrawingPad.js';
import { TopDownMap } from './TopDownMap.js';
import { TaggerCam } from './TaggerCam.js';
import { ColorPicker } from './ColorPicker.js';
import { validSpawnSpot } from './spawnSpot.js';
import { nearestPaletteIndex } from '../../shared/attributes.js';
import { inkProfileFor } from '../../shared/inkProfile.js';
import { buildCutout } from '../render/PaperCutout.js';
import { faceCanvas } from '../render/AnimalModels.js';
import { t, tr } from '../i18n.js';
import { augChips, augName } from '../ui/AugmentPicker.js';
import { maxWells, startWells, wellSpotProblem } from '../../shared/inkwell.js';

// 술래 화면 (IMG_1239 스타일 2분할)
//   왼쪽 = 실시간 3D 탑뷰(플레이어 카드는 위, 미니맵은 아래, 화면 전환은 오른쪽 아래)
//   오른쪽 = DIRECTOR: PENCIL INK 게이지 / 공책 도화지 + 세로 색 팔레트 / 속성·재소환 / 큰 SPAWN

const RECALL_SLOTS = 3;
const MINI_FPS = 14;

// 미리보기 부위 줄 순서 (몸통은 빼고)
const PART_ORDER = ['wing', 'head', 'arm', 'leg', 'spike', 'ear'];

export class TaggerView {
  constructor({ parent, session, balance, palette, attributes, judge, sfx }) {
    this.session = session;
    this.b = balance;
    this.palette = palette;
    this.attributes = attributes;
    this.judge = judge;
    this.sfx = sfx;
    this.active = true;
    // 재소환 칸: 칸 번호 고정(빈칸 = null). 대기방에서 고른 프리셋으로 미리 채운다 (2026-12-02 사용자)
    this.recall = Array.from({ length: RECALL_SLOTS }, (_, i) => PresetStore.picked()[i] || null).map((s) => (s ? this.recallEntry(s) : null));
    this.boss = false;
    this.allIn = false;
    this.preview = null;
    this.waiting = false;

    this.pad = new DrawingPad({ palette, classify: nearestPaletteIndex });
    this.picker = new ColorPicker(this.pad.rgb, { fit: true }); // 오른쪽 줄에 늘 보이는 색 칸 (2026-12-02 사용자: 5색 버튼 대신) — 크기는 CSS 가 정하고 그 크기로 다시 그린다
    this.placing = null; // SPAWN 을 누른 뒤 화면 클릭을 기다리는 그림
    this.attr = null; // 고른 속성 (null = 기본). 색과 무관 — 사용자 C안
    this.topdown = new TopDownMap({ session, palette, balance, mini: true }); // 미니맵
    this.cam = new TaggerCam({ session, palette, attributes, balance });
    // 왼쪽 화면 목록: 3D 탑뷰 + 플레이어별 따라가기 카메라
    this.leftViews = ['top', ...session.roster.players.map((p) => p.id)];
    this.viewIdx = 0;
    this.root = el('div', { class: 'view tagger-view' });
    parent.append(this.root);
    this.build();
    this.banner = new Banner(this.root);

    this.pad.on('change', () => this.schedulePreview());
    this.pad.on('tool', () => this.refreshTools());
    // 그리는 동안 연필 소리 (반복)
    const drawOff = () => this.sfx.stopLoop?.('draw');
    this.pad.canvas.addEventListener('pointerdown', (e) => e.button === 0 && this.sfx.startLoop?.('draw'));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.pad.canvas.addEventListener(ev, drawOff);
    this.picker.on('change', (rgb) => this.pad.setRgb(rgb));
    this.cam.on('pick', (w) => this.onPick(w));
    this.cam.root.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancelPlace();
    });
    this._off = [
      session.on('spawnResult', (r) => this.onSpawnResult(r)),
      // 잉크병·준비 시간 (2026-11-30)
      session.on('wellResult', (r) => {
        if (!r.ok) return toast(r.reason ? tr(r.reason) : t('tagger.badSpot'), 'warn');
        this.sfx.play('well_place');
        this.banner.show(t('tagger.wellPlaced'), { kind: 'info', ms: 1400, icon: 'ui.inkwell' });
      }),
      session.on(EV.WELL_GONE, (e) => {
        if (!session.isPlayer) this.sfx.play('well_gone'); // 혼자 시험(둘 다)이면 플레이어 화면이 이미 울림
        this.banner.show(t('tagger.wellErased', { name: session.nameOf(e.by) }), { kind: 'warn', ms: 2000, icon: 'ann.well_erased' });
      }),
      session.on(EV.PREP_END, () => this.banner.show(t('tagger.prepEnd'), { kind: 'boss', ms: 2600, icon: 'ann.start' })),
      session.on('snap', () => this.onSnap()),
      session.on(EV.BOSS, () => this.sfx.play('boss')),
      session.on(EV.DOOR_OPEN, () => this.banner.show(t('tagger.frenzy'), { kind: 'boss', ms: 3500, icon: 'ann.frenzy' })),
      session.on(EV.ONE_MIN, () => this.banner.show(t('game.oneMin'), { kind: 'warn', icon: 'ann.onemin' })),
      session.on(EV.PDEATH, (e) => this.banner.show(t('tagger.downed', { name: session.nameOf(e.id) }), { kind: 'good', ms: 1800, icon: 'ann.down' })),
      session.on(EV.PESCAPE, (e) => this.banner.show(t('tagger.escapedBanner', { name: session.nameOf(e.id) }), { kind: 'warn', icon: 'ann.escape' })),
      // 보급: 상자 위치 알림, 내 카드, 누가 무엇을 얻었나 (플레이어 카드·내 증강 줄)
      session.on(EV.SUPPLY, () => this.banner.show(t('supply.dropTagger'), { kind: 'warn', ms: 3500, icon: 'ann.drop' })),
      session.on('offer', (o) => o.side === 'tagger' && this.banner.show(t('supply.cards'), { kind: 'good', ms: 2200, icon: 'ann.cards' })),
      session.on(EV.AUG, (e) => {
        if (e.side === 'tagger') this.myAugs.replaceChildren(...augChips(session.taggerAugs, this.b, { small: true }));
        else {
          const r = this.prows.get(e.id);
          if (r) r.augs.replaceChildren(...augChips(session.augOf(e.id), this.b, { small: true }));
          if (!(session.role === 'both')) this.banner.show(t('supply.got', { name: session.nameOf(e.id), aug: augName(e.key) }), { kind: 'warn', ms: 1800, icon: 'aug.' + e.key });
        }
      }),
    ];
    this._key = (e) => this.onKey(e);
    window.addEventListener('keydown', this._key);
    this.refreshTools();
    this.refreshPreview();
  }

  build() {
    const S = this.session;
    // ── 왼쪽: 3D 무대 ─────────────────────────────────────────
    this.timer = el('div', { class: 'tg-timer' }, '10:00');
    this.timeBar = timeBar(); // 시간 옆 줄어드는 막대 (2026-12-02)
    this.viewLabel = el('span', { class: 'view-name' });
    const arrow = (dir) => el('button', { class: `view-arrow ${dir < 0 ? 'left' : 'right'}`, title: dir < 0 ? t('tagger.prevView') : t('tagger.nextView'), onclick: () => this.setView(this.viewIdx + dir) }, dir < 0 ? '◀' : '▶');

    // 플레이어 카드 (무대 위 왼쪽 위에 겹쳐 놓는다)
    this.cards = el('div', { class: 'tg-cards' });
    this.prows = new Map();
    for (const p of S.roster.players) {
      const hp = el('div', { class: 'mini-fill' });
      const hpText = el('span', { class: 'tg-hpnum' });
      const info = el('span', { class: 'tg-pinfo' });
      const augs = el('span', { class: 'tg-paugs' }); // 그 플레이어가 가진 보급 증강
      const face = faceCanvas(p.animal, 40);
      // 카드 배경 = 그 플레이어 토끼 모자·목도리 색 (2026-12-01 사용자 — 1P 빨강·2P 노랑·3P 초록·4P 파랑, 3D 화면 발밑 동그라미와 같은 색)
      const pc = playerColor(p.animal);
      const row = el('button', { class: 'tg-prow' + (pc ? ' tinted' : ''), style: pc ? { '--pc': pc.css } : null, title: t('tagger.followTitle', { name: p.name }), onclick: () => this.setView(this.leftViews.indexOf(p.id)) },
        el('span', { class: 'tg-pface' }, face),
        el('span', { class: 'tg-pbody' }, el('span', { class: 'tg-pname' }, p.name, info, augs), el('span', { class: 'mini-bar' }, hp), hpText));
      this.cards.append(row);
      this.prows.set(p.id, { row, hp, hpText, info, augs });
    }

    // 미니맵 (왼쪽 아래)
    this.miniWrap = el('div', { class: 'tg-mini' },
      this.topdown.canvas,
      el('span', { class: 'tg-mini-tag' }, t('tagger.minimap')));

    // 화면 전환 (오른쪽 아래): ◀ 3D 탑뷰 / 플레이어 이름 ▶
    this.viewSwitch = el('div', { class: 'view-switch' }, arrow(-1), this.viewLabel, arrow(1));
    this.placeHint = el('div', { class: 'place-hint', hidden: true }, t('tagger.placeHint'));

    this.stage = el('div', { class: 'tg-stage' },
      this.cam.root,
      this.cards,
      this.miniWrap,
      this.viewSwitch,
      this.placeHint);

    const left = el('section', { class: 'tg-left' },
      el('header', { class: 'tg-head' },
        el('span', { class: 'tg-badge' }, t('tagger.badge')),
        this.timer,
        this.timeBar.root,
        ),
      this.stage);

    // ── 오른쪽: DIRECTOR ─────────────────────────────────────
    // 보스·올인: SPAWN 옆에 3분의 1씩 (2026-12-02 사용자 — 예전엔 오른쪽 위 작은 버튼)
    this.bossBtn = el('button', { class: 'toggle spawn-toggle boss', onclick: () => this.toggle('boss') }, t('tagger.boss'));
    this.allInBtn = el('button', { class: 'toggle spawn-toggle allin', onclick: () => this.toggle('allIn') }, t('tagger.allIn'));

    // PENCIL INK 게이지 + %
    this.inkFill = el('i');
    this.inkPct = el('span', { class: 'ink-pct' }, '100%');
    this.inkCard = el('div', { class: 'ink-card' },
      el('span', { class: 'ink-ic' }, '✎'),
      el('div', { class: 'ink-main' },
        el('span', { class: 'ink-title' }, t('tagger.inkTitle')),
        el('div', { class: 'ink-gauge' }, this.inkFill)),
      this.inkPct,
      (this.myAugs = el('span', { class: 'tg-myaugs' }))); // 내 보급 증강

    // 공책 도화지 + 세로 색 팔레트
    this.spiral = el('div', { class: 'pad-spiral' });
    for (let i = 0; i < 12; i++) this.spiral.append(el('i'));
    this.padWrap = el('div', { class: 'tg-padwrap' }, this.spiral, this.pad.canvas);

    // 오른쪽 줄: 색 칸(채도·밝기 네모 + 색상 막대)이 늘 보인다 → 지우개 · 전부 지우기 (2026-12-02 사용자: 5색·🎨 팝업 대신)
    this.eraserBtn = el('button', { class: 'tool pal-tool eraser', title: t('tagger.eraser'), onclick: () => this.pad.setEraser(!this.pad.eraser) }, icon('ui.eraser', '⌫'));
    this.trashBtn = el('button', { class: 'tool pal-tool', title: t('tagger.clear'), onclick: () => this.pad.clear() }, '🗑');
    this.paletteCol = el('div', { class: 'tg-palette' }, this.picker.root, el('div', { class: 'pal-sep' }), this.eraserBtn, this.trashBtn);
    this.desk = el('div', { class: 'tg-desk' }, this.padWrap, this.paletteCol);

    // 속성 (색과 분리 — C안)
    this.attrKeys = [null, ...this.palette.filter(Boolean).map((p) => p.key)];
    this.attrBtns = this.attrKeys.map((k, i) =>
      el('button', { class: 'attr-btn', title: `${k ? t('attr.' + k) : t('attr.none')} (${i})`, onclick: () => this.setAttr(k) },
        k ? icon('icon.' + k, this.attributes[k].icon) : el('span', { class: 'attr-none' }, '—'),
        el('span', { class: 'attr-name' }, k ? t('attr.' + k) : t('attr.none'))),
    );
    this.attrRow = el('div', { class: 'attr-row' }, el('span', { class: 'attr-label' }, t('tagger.attrTitle')), ...this.attrBtns);

    // 도구 (굵기 · 되돌리기)
    this.brushBtns = BRUSHES.map((b) => el('button', { class: 'tool brush', title: t('brush.' + b.key), onclick: () => this.pad.setWidth(b.w) }, el('i', { style: { width: `${b.w / 2.4}px`, height: `${b.w / 2.4}px` } })));
    this.undoBtn = el('button', { class: 'tool', title: t('tagger.undo'), onclick: () => this.pad.undo() }, '↶');
    this.cpSwatch = el('span', { class: 'cp-swatch' });
    this.cpHex = el('span', { class: 'cp-hex' });
    this.toolRow = el('div', { class: 'tg-toolrow' }, ...this.brushBtns, this.undoBtn, el('span', { class: 'grow' }), this.cpSwatch, this.cpHex);

    this.previewEl = el('div', { class: 'tg-preview' });
    this.partThumb = new PartThumb(84); // 게임이 이해한 부위 (2026-12-03)
    this.slots = el('div', { class: 'tg-slots' });
    this.spawnBtn = el('button', { class: 'spawn-btn', onclick: () => (this.placing ? this.cancelPlace() : this.beginPlace(this.pad.getStrokes(), true)) }, 'SPAWN');
    // 잉크병 놓기 (2026-11-30): 개수 · 비용 · 버튼 → 무대 클릭
    this.wellCount = el('span', { class: 'well-count' });
    this.wellBtn = el('button', { class: 'well-btn', onclick: () => (this.placing?.well ? this.cancelPlace() : this.beginWell()) }, icon('ui.inkwell', '🧪'), (this.wellLabel = el('span', {}, t('tagger.wellBtn'))));
    this.wellRow = el('div', { class: 'tg-wellrow' }, this.wellCount, this.wellBtn);

    // 2026-12-02 사용자: 맨 위 DIRECTOR 띠는 빼고 잉크 게이지부터 (도화지·색 칸이 그만큼 커진다)
    const right = el('section', { class: 'tg-right' },
      this.inkCard,
      this.desk,
      this.attrRow,
      this.toolRow,
      this.previewEl,
      el('div', { class: 'tg-slots-wrap' }, el('span', { class: 'slots-label' }, t('tagger.recall')), this.slots),
      this.wellRow,
      el('div', { class: 'tg-spawnrow' }, this.spawnBtn, this.bossBtn, this.allInBtn));

    this.root.append(left, right);
    this.renderSlots();
    this.setView(0);
  }

  // 왼쪽 화면 전환. 오른쪽 도화지는 그대로라 그리던 그림은 계속 그릴 수 있다.
  setView(i) {
    const n = this.leftViews.length;
    this.viewIdx = ((i % n) + n) % n;
    const v = this.leftViews[this.viewIdx];
    const isTop = v === 'top';
    this.cam.setMode(isTop ? 'top' : v);
    this.viewLabel.textContent = isTop ? t('tagger.topView') : t('tagger.camView', { name: this.session.nameOf(v) });
    this.viewSwitch.classList.toggle('following', !isTop);
    for (const [id, r] of this.prows) r.row.classList.toggle('watching', id === v);
  }

  setActive(on) {
    this.active = on;
    this.root.hidden = !on;
  }

  onKey(e) {
    if (!this.active || e.target instanceof HTMLInputElement) return;
    if (e.code.startsWith('Digit')) {
      // 0 = 기본, 1~5 = 속성 고르기
      const n = Number(e.code.slice(5));
      if (n >= 0 && n < this.attrKeys.length) this.setAttr(this.attrKeys[n]);
    }
    if (e.code === 'Escape') this.cancelPlace();
    if (e.code === 'KeyE') this.pad.setEraser(!this.pad.eraser);
    if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) this.pad.undo();
    if (e.code === 'Enter') this.beginPlace(this.pad.getStrokes(), true);
    if (e.code === 'ArrowLeft') this.setView(this.viewIdx - 1);
    if (e.code === 'ArrowRight') this.setView(this.viewIdx + 1);
  }

  setAttr(k) {
    this.attr = k;
    this.refreshTools();
    this.refreshPreview();
  }

  toggle(k) {
    this[k] = !this[k];
    if (k === 'allIn' && this.allIn) this.boss = true;
    if (k === 'boss' && !this.boss) this.allIn = false;
    this.refreshTools();
    this.refreshPreview();
  }

  refreshTools() {
    const hex = '#' + this.pad.rgb.toString(16).padStart(6, '0');
    this.cpSwatch.style.background = hex;
    this.cpHex.textContent = hex.toUpperCase();
    this.picker.root.classList.toggle('dim', this.pad.eraser);
    this.attrBtns.forEach((b, i) => b.classList.toggle('on', this.attrKeys[i] === this.attr));
    this.brushBtns.forEach((b, i) => b.classList.toggle('on', this.pad.width === BRUSHES[i].w));
    this.eraserBtn.classList.toggle('on', this.pad.eraser);
    this.bossBtn.classList.toggle('on', this.boss);
    this.allInBtn.classList.toggle('on', this.allIn);
  }

  judgeOpts() {
    const s = this.session.latest;
    return {
      boss: this.boss,
      allIn: this.allIn,
      attr: this.attr,
      ink: s ? s.ink : 0,
      frenzy: !!s?.open,
      inkProfile: this.inkProfile(),
      bossReadyIn: s ? s.bossIn : 0,
    };
  }

  // 인원수 × 맵 보정 (방장 Match 와 같은 함수 → 미리보기 HP 가 실제와 같다)
  inkProfile() {
    const s = this.session;
    return inkProfileFor(this.b, { solo: s.solo, playerCount: s.playerCount, mapId: s.map?.id });
  }

  schedulePreview() {
    clearTimeout(this._pv);
    this._pv = setTimeout(() => this.refreshPreview(), 40);
  }

  refreshPreview() {
    const strokes = this.pad.getStrokes();
    const r = this.judge.judge(strokes, this.judgeOpts());
    this.preview = r;
    const parts = [];
    if (r.attrs?.length) {
      for (const a of r.attrs) {
        const A = this.attributes[a.key];
        parts.push(el('span', { class: 'chip', style: { '--c': A.aura } }, icon('icon.' + a.key, A.icon), ` ${t('attr.' + a.key)}${a.w < 1 ? ' 50%' : ''}`));
      }
    }
    if (r.traits?.fly) parts.push(el('span', { class: 'chip' }, icon('icon.fly', '🪽'), ' ' + t('trait.fly')));
    if (r.traits?.dash) parts.push(el('span', { class: 'chip' }, icon('icon.dash', '💨'), ' ' + t('trait.dash')));
    if (r.stats?.ranged) parts.push(el('span', { class: 'chip' }, icon('icon.ranged', '🎯'), ' ' + t('trait.ranged', { m: r.stats.ranged })));
    // 수치 네 칸 (2026-12-03 사용자 "비는 부분이 많다" → 미리보기 오른쪽에 HP·키·속도·잉크)
    const tile = (k, v) => el('div', { class: 'pv-stat' }, el('span', { class: 'pv-stat-k' }, t('pv.' + k)), el('span', { class: 'pv-stat-v' }, v));
    // 네 칸은 늘 같은 자리·같은 크기 (2026-12-03 사용자) — 아직 수치가 없으면 '–'
    const st = r.stats;
    const stats = strokes.length ? [tile('hp', st ? st.hp : '–'), tile('height', st ? `${st.height}m` : '–'), tile('speed', st ? st.speed : '–'), tile('ink', r.cost)] : [];
    // 부위 한 줄 — 글자색 = 작은 그림의 부위 색 (범례 겸)
    const pc = r.traits?.parts;
    const partSpans = pc ? PART_ORDER.filter((k) => pc[k] > 0).map((k) => el('span', { class: 'pv-part', style: { color: PART_COLORS[k] } }, t('part.' + k, { n: pc[k] }))) : [];
    if (pc && strokes.length) this.partThumb.draw(r.traits.partMap, this.b.judge.grid);
    let reason = r.ok ? null : tr(r.reason);
    // 아직 안 그렸으면 "그림을 그려 주세요" 한 줄만 칸 가운데에 (2026-12-02 사용자)
    this.previewEl.classList.toggle('empty', !strokes.length);
    const text = el('div', { class: 'pv-text' },
      // (replaceChildren 은 null 을 "null" 글자로 넣으므로 빈 것은 배열 펼치기로 뺀다)
      ...(parts.length ? [el('div', { class: 'chips' }, parts)] : []),
      ...(strokes.length ? [el('div', { class: 'pv-parts' }, ...(partSpans.length ? partSpans : [el('span', { class: 'pv-part' }, t('part.none'))]))] : []),
      reason ? el('div', { class: 'pv-reason' }, reason) : el('div', { class: 'pv-ok' }, t('tagger.ready', { kind: t('kind.' + (r.kind || 'normal')) })),
    );
    this.partThumb.canvas.title = t('part.thumbTitle');
    this.previewEl.replaceChildren(...(strokes.length ? [this.partThumb.canvas] : []), text, ...(stats.length ? [el('div', { class: 'pv-stats' }, stats)] : []));
    this.spawnBtn.disabled = !this.placing && (!r.ok || this.waiting);
  }

  onSnap() {
    const s = this.session.latest;
    this.refreshWells(s);
    if (s.prep > 0) {
      this.timer.textContent = t('tagger.prep', { t: fmtTime(s.prep) });
      this.timer.classList.add('prep');
      this.timeBar.set(1);
      if (!this._prepShown) {
        this._prepShown = true;
        this.banner.show(t('tagger.prepBanner', { n: startWells(this.b, this.session.map.id) }), { kind: 'info', ms: 5000, icon: 'ui.inkwell' });
      }
      return this.snapRest(s);
    }
    this.timer.classList.remove('prep');
    this.timer.textContent = s.open ? t('tagger.doorOpen') : fmtTime(s.left);
    this.timeBar.set(s.left / (this.session.duration || 1), s.left <= 60 || !!s.open);
    this.snapRest(s);
  }

  // 잉크병 칸: 놓인 수 / 최대, 버튼은 놓을 수 있을 때만 (준비 중엔 처음 병 수까지 공짜, 경기 중엔 비용·쿨다운)
  refreshWells(s) {
    const S = this.session, max = maxWells(this.b, S.map.id);
    const n = S.wells.size, prep = s.prep > 0;
    const limit = prep ? startWells(this.b, S.map.id) : max;
    this.wellCount.textContent = t('tagger.wellCount', { n, max });
    const cd = !prep && s.wellIn > 0;
    this.wellLabel.textContent = this.placing?.well ? t('tagger.placingBtn') : cd ? `${Math.ceil(s.wellIn)}s` : prep ? t('tagger.wellBtn') : `${t('tagger.wellBtn')} · ${t('tagger.inkCost', { n: this.b.inkwell.cost })}`;
    this.wellBtn.disabled = !this.placing?.well && (n >= limit || cd || (!prep && !s.open && s.ink < this.b.inkwell.cost));
    this.wellBtn.classList.toggle('placing', !!this.placing?.well);
  }

  snapRest(s) {
    this.timer.classList.toggle('warn', s.left <= 60 || s.open);
    // PENCIL INK 게이지 (%) — 문이 열리면 무제한
    const pct = s.open ? 100 : Math.max(0, Math.min(100, (s.ink / Math.max(1, s.inkMax)) * 100));
    this.inkFill.style.width = `${pct}%`;
    this.inkFill.classList.toggle('low', pct < 25);
    this.inkPct.textContent = s.open ? '∞' : `${Math.floor(pct)}%`;
    this.inkCard.classList.toggle('frenzy', s.open);
    this.bossBtn.title = s.bossIn > 0 ? t('tagger.bossWait', { n: Math.ceil(s.bossIn) }) : '';
    this.snapSounds(s);
    for (const [id, r] of this.prows) {
      const p = s._p.get(id);
      if (!p) continue;
      const ratio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
      r.hp.style.width = `${ratio * 100}%`;
      r.hp.classList.toggle('low', ratio < 0.35);
      r.hpText.textContent = `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`;
      r.row.classList.toggle('dead', p.st !== PSTATE.ALIVE);
      r.info.textContent = p.st === PSTATE.DEAD ? t('tagger.dead') : p.st === PSTATE.ESCAPED ? t('tagger.escaped') : p.st === PSTATE.OUT ? t('tagger.out') : '';
    }
    const now = performance.now();
    if (!this._lastPv || now - this._lastPv > 250) {
      this._lastPv = now;
      this.refreshPreview();
    }
  }

  // 소환 순서: 그림 → SPAWN(또는 재소환 칸) → 화면 클릭. Esc·우클릭 = 취소.
  beginPlace(strokes, fromPad) {
    if (this.waiting || !strokes.length) return;
    const r = this.judge.judge(strokes, this.judgeOpts());
    if (!r.ok) return toast(tr(r.reason), 'warn');
    this.placing = { strokes, fromPad };
    this.showPlacing(true);
  }

  cancelPlace() {
    if (!this.placing) return;
    this.placing = null;
    this.showPlacing(false);
  }

  beginWell() {
    if (this.wellBtn.disabled) return;
    this.placing = { well: true };
    this.showPlacing(true);
  }

  showPlacing(on) {
    const well = on && this.placing?.well;
    this.stage.classList.toggle('placing', on);
    this.placeHint.hidden = !on;
    this.placeHint.textContent = well ? t('tagger.wellHint') : t('tagger.placeHint');
    this.spawnBtn.classList.toggle('placing', on && !well);
    this.spawnBtn.textContent = on && !well ? t('tagger.placingBtn') : 'SPAWN';
    if (this.session.latest) this.refreshWells(this.session.latest);
    this.refreshPreview();
  }

  // 잉크병을 놓을 수 없는 이유 키 (null = 놓을 수 있음) — 방장과 같은 규칙
  wellProblem(w) {
    const S = this.session;
    const players = S.players().map((p) => ({ x: p.x, z: p.z, alive: p.st === PSTATE.ALIVE }));
    return wellSpotProblem({ b: this.b, map: S.map, x: w.x, z: w.z, wells: [...S.wells.values()], players, prep: S.prepLeft > 0 });
  }

  validSpot(w) {
    if (this.placing?.well) return !this.wellProblem(w);
    return validSpawnSpot({ session: this.session, balance: this.b, map: this.session.map, p: w });
  }

  onPick(w) {
    this.cam.target = w;
    if (!this.placing) return;
    if (this.placing.well) {
      const problem = this.wellProblem(w);
      if (problem) return toast(t(problem), 'warn');
      this.placing = null;
      this.showPlacing(false);
      this.session.send({ t: MSG.WELL, x: w.x, z: w.z });
      return;
    }
    if (!this.validSpot(w)) return toast(t('tagger.badSpot'), 'warn');
    const { strokes, fromPad } = this.placing;
    this.placing = null;
    this.showPlacing(false);
    this.waiting = true;
    this.lastSent = { strokes, fromPad };
    this.session.send({ t: MSG.SPAWN, strokes, x: w.x, z: w.z, boss: this.boss, allIn: this.allIn, attr: this.attr });
    this.refreshPreview();
  }

  // 술래 알림 소리 (2026-12-03): 보스 대기 끝 · 잉크병이 다 자람 (병마다 한 번, 처음 받은 스냅샷의 병은 조용히)
  snapSounds(s) {
    if (this._bossIn > 0 && !(s.bossIn > 0)) this.sfx.play('boss_ready');
    this._bossIn = s.bossIn;
    const first = !this._grown;
    this._grown ??= new Set();
    for (const [id, w] of this.session.wells) {
      if (this._grown.has(id) || w.grownAt > s.time) continue;
      this._grown.add(id);
      if (!first) this.sfx.play('well_grown');
    }
  }

  onSpawnResult(r) {
    this.waiting = false;
    if (!r.ok) {
      toast(r.reason ? tr(r.reason) : t('spawn.failed'), 'warn');
      this.refreshPreview();
      return;
    }
    this.banner.show(t('tagger.spawnSoon', { icons: r.reason }), { kind: 'info', ms: 1800 });
    const sent = this.lastSent;
    if (sent?.strokes) DrawingStore.save(sent.strokes); // AI 술래도 쓰게 이 PC 에 저장 (2026-11-29)
    if (sent?.fromPad) {
      this.pushRecall(sent.strokes);
      this.pad.clear();
    }
    if (this.allIn) {
      this.sfx.play('allin'); // 올인 소환 '쿠구궁' (2026-12-03)
      this.allIn = false;
    }
    if (this.boss) this.boss = false;
    this.refreshTools();
    this.refreshPreview();
  }

  recallEntry(strokes) {
    return { key: JSON.stringify(strokes), strokes, thumb: buildCutout(strokes, this.palette, { outline: 8 }).canvas };
  }

  // 도화지에서 소환한 그림: 이미 칸에 있으면 그대로, 빈칸이 있으면 첫 빈칸에, 다 찼으면 예전처럼 맨 앞에 넣고 맨 뒤를 밀어낸다
  pushRecall(strokes) {
    const key = JSON.stringify(strokes);
    if (this.recall.some((r) => r?.key === key)) return;
    const e = this.recallEntry(strokes);
    const free = this.recall.indexOf(null);
    if (free >= 0) this.recall[free] = e;
    else this.recall = [e, ...this.recall.slice(0, RECALL_SLOTS - 1)];
    this.renderSlots();
  }

  // 빈칸을 누르면 지금 도화지 그림이 그 칸에 들어간다 (준비 시간에 미리 그려 두기, 2026-12-02 사용자). 잉크는 소환할 때 든다
  putSlot(i) {
    const strokes = this.pad.getStrokes();
    if (!strokes.length) return toast(t('tagger.slotNeedDrawing'), 'warn');
    const key = JSON.stringify(strokes);
    if (this.recall.some((r) => r?.key === key)) return toast(t('tagger.slotDup'), 'warn');
    this.recall[i] = this.recallEntry(strokes);
    this.pad.clear();
    this.renderSlots();
  }

  clearSlot(i) {
    this.recall[i] = null;
    this.renderSlots();
  }

  renderSlots() {
    const nodes = [];
    for (let i = 0; i < RECALL_SLOTS; i++) {
      const r = this.recall[i];
      if (!r) {
        nodes.push(el('button', { class: 'slot empty', title: t('tagger.slotPut'), onclick: () => this.putSlot(i) }, t('tagger.emptySlot')));
        continue;
      }
      const res = this.judge.judge(r.strokes, { ...this.judgeOpts(), boss: false, allIn: false });
      const thumb = r.thumb;
      thumb.className = 'slot-thumb';
      const x = el('span', { class: 'slot-x', role: 'button', title: t('tagger.slotClear'), onclick: (e) => (e.stopPropagation(), this.clearSlot(i)) }, '×');
      nodes.push(
        el('div', { class: 'slot-wrap' },
          el('button', { class: 'slot', title: t('tagger.slotTitle'), onclick: () => this.beginPlace(r.strokes, false) }, thumb, el('span', { class: 'slot-cost' }, `${res.icons || ''} · ${t('tagger.inkCost', { n: res.cost })}`)),
          x),
      );
    }
    this.slots.replaceChildren(...nodes);
  }

  update(dt, time) {
    if (!this.active) return;
    const spot = this.cam.target;
    this.cam.hoverValid = spot ? this.validSpot(spot) : false;
    this.cam.render(dt, time, spot, this.cam.hoverValid);
    // 미니맵은 14fps 면 충분하다
    this._miniAcc = (this._miniAcc || 0) + dt;
    if (this._miniAcc >= 1 / MINI_FPS) {
      this._miniAcc = 0;
      this.topdown.render(time);
    }
  }

  dispose() {
    this.sfx.stopLoop?.('draw');
    this._off.forEach((f) => f());
    window.removeEventListener('keydown', this._key);
    this.topdown.dispose();
    this.cam.dispose();
    this.root.remove();
  }
}
