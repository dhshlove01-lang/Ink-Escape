import { GUN_FEEL } from '../../config/gunfeel.js';
import { el, fmtTime, icon } from '../ui/dom.js';
import { faceCanvas } from '../render/AnimalModels.js';
import { PSTATE, STATUS_BIT } from '../../shared/protocol.js';
import { t } from '../i18n.js';
import { augChips } from '../ui/AugmentPicker.js';
import { grenadeMax } from '../../shared/augmentMath.js';
import { timeBar } from '../ui/TimeBar.js';
import { maxWells } from '../../shared/inkwell.js';

// 상태 이상 표시 순서: [비트, 아이콘·글씨 키, 그림이 없을 때 글자]
const STATUS_LIST = [
  [STATUS_BIT.BURN, 'burn', '🔥'],
  [STATUS_BIT.SLOW, 'slow', '❄'],
  [STATUS_BIT.POISON, 'poison', '☠'],
  [STATUS_BIT.INVULN, 'invuln', '✨'],
];

// 플레이어 HUD: 타이머, 보스 HP, 팀원, 내 HP·상태이상·하트, 탄약·지우개, 조준점, 부활 게이지, 안내.

// 값이 바뀔 때만 DOM 에 쓴다 — 같은 값을 매 프레임 쓰면 브라우저가 스타일·배치를 매번 다시 계산한다 (2026-11-29 성능)
const setText = (e, v) => {
  if (e._txt !== v) {
    e._txt = v;
    e.textContent = v;
  }
};
const setHtml = (e, v) => {
  if (e._html !== v) {
    e._html = v;
    e.innerHTML = v;
  }
};
const setWidth = (e, frac) => {
  const v = `${Math.round(frac * 1000) / 10}%`;
  if (e._w !== v) {
    e._w = v;
    e.style.width = v;
  }
};
const setHidden = (e, h) => {
  if (e.hidden !== h) e.hidden = h;
};
const setClass = (e, name, on) => {
  if (e.classList.contains(name) !== on) e.classList.toggle(name, on);
};

export class Hud {
  constructor(parent, session, attributes, balance) {
    this.b = balance;
    this.session = session;
    this.attributes = attributes;
    this.root = el('div', { class: 'hud' });
    parent.append(this.root);

    this.timer = el('div', { class: 'hud-timer' }, '10:00');
    this.timerSub = el('div', { class: 'hud-timer-sub' });
    this.bossName = el('div', { class: 'hud-boss-label' });
    this.bossFill = el('div', { class: 'hud-boss-fill' });
    this.boss = el('div', { class: 'hud-boss', hidden: true }, this.bossName, el('div', { class: 'hud-boss-bar' }, this.bossFill));
    this.wells = el('div', { class: 'hud-wells', hidden: true }); // 남은 잉크병 개수만 (위치는 안 알려 줌, 2026-11-30)
    this.timeBar = timeBar(); // 시간 옆 줄어드는 막대 (2026-12-02)
    this.root.append(el('div', { class: 'hud-top' }, el('div', { class: 'hud-timerow' }, this.timer, this.timeBar.root), this.timerSub, this.wells, this.boss));

    this.team = el('div', { class: 'hud-team' });
    this.teamRows = new Map();
    for (const p of session.roster.players) {
      if (p.id === session.me) continue;
      const face = faceCanvas(p.animal, 44);
      const faceDead = faceCanvas(p.animal, 44, { dead: true });
      const hp = el('div', { class: 'mini-fill' });
      const info = el('div', { class: 'team-info' });
      const row = el('div', { class: 'team-row' }, el('div', { class: 'team-face' }, face, faceDead), el('div', { class: 'team-body' }, el('div', { class: 'team-name' }, p.name), el('div', { class: 'mini-bar' }, hp), info));
      faceDead.hidden = true;
      this.team.append(row);
      this.teamRows.set(p.id, { row, hp, info, face, faceDead });
    }
    this.root.append(this.team);

    this.hpFill = el('div', { class: 'hp-fill' });
    this.hpText = el('div', { class: 'hp-text' });
    this.hearts = el('div', { class: 'hearts' });
    // 상태 이상: 그림 아이콘 + 짧은 이름 (2026-12-01 — 예전엔 이모지 글자)
    this.status = el('div', { class: 'status-icons' });
    this.statusChips = STATUS_LIST.map(([bit, key, emoji]) => {
      const chip = el('span', { class: 'st-chip', hidden: true }, icon('icon.st_' + key, emoji), el('span', { class: 'st-name' }, t('status.' + key)));
      this.status.append(chip);
      return [bit, chip];
    });
    // 가진 증강 (HP 위 아이콘 줄) + 구급 상자 방향 화살표 (화면 가장자리, 8방향 — 2026-11-30 사용자)
    this.augs = el('div', { class: 'hud-augs' });
    // 구급 상자 위치 (2026-12-02 사용자: 화면 가장자리를 옮겨 다니는 세모 대신 한 자리에 고정된 화살표가 그 방향으로 돈다)
    this.crate = el('div', { class: 'hud-medkit', hidden: true },
      (this.crateArrow = el('span', { class: 'medkit-arrow', html: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 3 L35 21 L25 21 L25 37 L15 37 L15 21 L5 21 Z" fill="currentColor" stroke="#0d0b10" stroke-width="2.5" stroke-linejoin="round"/></svg>' })),
      el('span', { class: 'medkit-label' }, '➕ ', (this.crateDist = el('b', {}))));
    this.root.append(this.crate);
    this.stamFill = el('div', { class: 'stam-fill' });
    this.stam = el('div', { class: 'stam-bar' }, this.stamFill);
    // 경험치 칸 (HP 바 아래 파란 칸 + 레벨 — 2026-11-30 사용자)
    this.xpFill = el('div', { class: 'xp-fill' });
    this.xpLv = el('span', { class: 'xp-lv' });
    this.xp = el('div', { class: 'xp-row' }, this.xpLv, el('div', { class: 'xp-bar' }, this.xpFill));
    this.root.append(el('div', { class: 'hud-bl' }, this.augs, this.status, this.hearts, el('div', { class: 'hp-row' }, el('span', { class: 'hp-label' }, 'HP'), this.hpText), el('div', { class: 'hp-bar' }, this.hpFill), this.xp, this.stam));

    this.ammo = el('div', { class: 'ammo' });
    // 지우개 수류탄: 가질 수 있는 칸만큼 그림을 놓고 쓸 수 있는 것만 또렷하게 (2026-11-30 사용자: "지우개 2 (G)" 글씨가 잘 안 보임)
    this.grenSlots = el('div', { class: 'gren-slots' });
    this.gren = el('div', { class: 'gren' }, this.grenSlots, el('span', { class: 'gren-key' }, 'G'));
    this.root.append(el('div', { class: 'hud-br' }, this.ammo, this.gren));

    this.cross = el('div', { class: 'crosshair' }, el('i'), el('i'), el('i'), el('i'));
    this.hitmark = el('div', { class: 'hitmark' });
    this.ring = el('div', { class: 'revive-ring', hidden: true });
    this.prompt = el('div', { class: 'prompt', hidden: true });
    this.center = el('div', { class: 'center-msg', hidden: true });
    this.root.append(this.cross, this.hitmark, this.ring, this.prompt, this.center);
    this.dmg = el('div', { class: 'dmg-flash' });
    this.red = el('div', { class: 'red-tint' });
    this.root.append(this.dmg, this.red);
    this.lastHp = null;
  }

  setAugments(aug) {
    this.augs.replaceChildren(...augChips(aug, this.b, { small: true }));
  }

  update({ weapon, me, prompt, center, revive, boss, stamina, crate }) {
    // 구급 상자 화살표: 화면 위쪽 가운데 한 자리에서 상자 쪽으로 돈다 (angle 0 = 앞, 시계 방향). 상자가 있는 동안 늘 보임
    setHidden(this.crate, !crate);
    if (crate) {
      const deg = Math.round((crate.angle * 180) / Math.PI);
      if (this.crate._deg !== deg) {
        this.crate._deg = deg;
        this.crateArrow.style.transform = `rotate(${deg}deg)`;
      }
      setText(this.crateDist, `${Math.round(crate.dist)}m`);
    }
    // 달리기 기력 (가득이면 흐리게, 바닥나 쉬는 중이면 빨갛게)
    if (stamina) {
      setWidth(this.stamFill, stamina.value);
      setClass(this.stam, 'full', stamina.value >= 1);
      setClass(this.stam, 'tired', !!stamina.exhausted);
    }
    const s = this.session.latest;
    if (s) {
      setHidden(this.wells, !(s.wn >= 0));
      if (s.wn >= 0) setText(this.wells, t('hud.wells', { n: s.wn, max: maxWells(this.b, this.session.map.id) }));
      if (s.prep > 0) {
        // 준비 시간: 술래가 준비하는 동안 둘러보기 (처음 한 번 안내)
        setText(this.timer, t('hud.prep', { t: fmtTime(s.prep) }));
        setClass(this.timer, 'prep', true);
        this.timeBar.set(1);
        setText(this.timerSub, t('hud.prepBanner'));
      } else if (s.open) {
        setClass(this.timer, 'prep', false);
        setText(this.timer, t('hud.escape'));
        setClass(this.timer, 'open', true);
        this.timeBar.set(s.left / (this.session.duration || 1), true);
        setText(this.timerSub, t('hud.escapeSub'));
      } else {
        setClass(this.timer, 'prep', false);
        setText(this.timer, fmtTime(s.left));
        setClass(this.timer, 'warn', s.left <= 60);
        this.timeBar.set(s.left / (this.session.duration || 1), s.left <= 60);
        setText(this.timerSub, this.session.doorRevealed >= 0 ? t('hud.doorHint') : '');
      }
      for (const [id, r] of this.teamRows) {
        const p = s._p.get(id);
        if (!p) continue;
        setWidth(r.hp, p.hp / p.maxHp);
        const dead = p.st === PSTATE.DEAD;
        setHidden(r.face, dead);
        setHidden(r.faceDead, !dead);
        setClass(r.row, 'dead', dead || p.st === PSTATE.OUT);
        let info = '';
        if (p.st === PSTATE.DEAD) info = p.revIn > 0 ? t('hud.revIn', { n: Math.ceil(p.revIn) }) : p.revIn === 0 ? t('hud.revNow') : t('hud.dead');
        else if (p.st === PSTATE.ESCAPED) info = t('hud.escaped');
        else if (p.st === PSTATE.OUT) info = t('hud.out');
        else if (p.bits & STATUS_BIT.AFK) info = t('hud.afk');
        setText(r.info, info);
      }
    }
    if (me) {
      setWidth(this.hpFill, me.hp / me.maxHp);
      setText(this.hpText, `${me.hp} / ${me.maxHp}`);
      setWidth(this.xpFill, me.xp ?? 0);
      setText(this.xpLv, t('hud.level', { n: me.lv ?? 0 }));
      setClass(this.xp, 'max', (me.lv ?? 0) >= this.b.xp.levels.length);
      if (this.lastHp !== null && me.hp <= this.lastHp - 3) this.flashDamage();
      if (this.lastHp === null || me.hp > this.lastHp || me.hp <= this.lastHp - 3) this.lastHp = me.hp;
      for (const [bit, chip] of this.statusChips) setHidden(chip, !(me.bits & bit));
      setText(this.hearts, this.session.playerCount === 1 ? '❤'.repeat(Math.max(0, me.lives)) + '🖤'.repeat(Math.max(0, 2 - me.lives)) : '');
      this.updateGrenades(me);
    }
    if (weapon) {
      setHtml(this.ammo, weapon.reloading ? `<b>${t('hud.reloading')}</b>` : `<b>${weapon.ammo}</b> / ∞`);
    }
    setHidden(this.prompt, !prompt);
    if (prompt) setText(this.prompt, prompt);
    setHidden(this.center, !center);
    if (center) setText(this.center, center);
    setHidden(this.ring, !revive);
    if (revive) this.ring.style.setProperty('--p', `${Math.round(revive * 100)}%`);
    setHidden(this.boss, !boss);
    if (boss) {
      const label = `${boss.kind} ${boss.attrs.map((a) => a.key).join(',')}`;
      if (this._bossLabel !== label) {
        this._bossLabel = label;
        this.bossName.replaceChildren(boss.kind === 'giant' ? t('hud.giant') : t('hud.boss'), ...boss.attrs.map((a) => icon('icon.' + a.key, this.attributes[a.key].icon)));
      }
      setWidth(this.bossFill, boss.hp / boss.maxHp);
    }
  }

  // 지우개 칸: 최대 개수(증강 '지우개 장인'이면 늘어남)만큼 그림, 가진 만큼 또렷하게. 값이 바뀔 때만 다시 그린다
  updateGrenades(me) {
    const max = Math.max(me.gren, grenadeMax(this.b, this.session.playerAugs?.get(me.id) || {}));
    const key = me.gren + '/' + max;
    if (this.grenSlots._key === key) return;
    const gained = this.grenSlots._n !== undefined && me.gren > this.grenSlots._n;
    this.grenSlots._key = key;
    this.grenSlots._n = me.gren;
    this.grenSlots.replaceChildren(...Array.from({ length: max }, (_, i) =>
      el('span', { class: 'gren-slot' + (i < me.gren ? ' on' : '') + (gained && i === me.gren - 1 ? ' pop' : '') }, icon('vfx.grenade', '🧽'))));
    this.gren.title = t('hud.grenades', { n: me.gren });
    this.gren.setAttribute('aria-label', this.gren.title);
  }

  flashDamage() {
    this.dmg.classList.remove('on');
    void this.dmg.offsetWidth;
    this.dmg.classList.add('on');
  }

  // 히트마커: 1.3배로 떴다가 0.12초 동안 1.0배로 줄며 사라짐 (style.css .hitmark.on). 처치 한 발은 빨강
  hit(kill) {
    this.hitmark.style.setProperty('--hm-from', GUN_FEEL.hitmarker.from);
    this.hitmark.style.setProperty('--hm-sec', GUN_FEEL.hitmarker.sec + 's');
    this.hitmark.className = 'hitmark';
    void this.hitmark.offsetWidth; // 애니메이션 다시 시작
    this.hitmark.className = 'hitmark on' + (kill ? ' kill' : '');
  }

  // 크로스헤어 블룸: 가운데에서 선까지 px (GunFeel.CrosshairBloom)
  setSpread(px) {
    const v = Math.round(px * 2) / 2;
    if (v === this._gap) return;
    this._gap = v;
    this.cross.style.setProperty('--gap', v + 'px');
    this.cross.style.setProperty('--cs', (0.55 + (v / 22) * 0.45).toFixed(3)); // 그림 크로스헤어는 크기로 벌어짐
  }

  redAlert(ms = 2000) {
    this.red.classList.add('on');
    clearTimeout(this._red);
    this._red = setTimeout(() => this.red.classList.remove('on'), ms);
  }

  dispose() {
    this.root.remove();
  }
}
