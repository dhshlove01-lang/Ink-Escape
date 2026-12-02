import { el, toast } from './dom.js';
import { t } from '../i18n.js';
import { buildCutout } from '../render/PaperCutout.js';
import { drawingId } from '../../shared/drawingId.js';
import { GALLERY } from '../../config/gallery.js';
import { presetSaveButton } from './PresetView.js';

// 결과 화면의 "술래 그림 좋아요" 칸 (2026-11-30 사용자: 보스가 그린 그림이 마음에 들면 자율로 좋아요).
// 저장소는 몰라도 된다 — DrawingGallery 인터페이스(src/net/gallery)만 쓴다.
//   drawings  이번 판 술래가 소환한 그림들 [strokes, ...] (중복 없음)
//   canLike   false = 술래 본인 (자기 그림 수만 본다)
//   canSave   술래 본인: 그림마다 "+ 프리셋" (2026-12-02) · gallery 가 null 이면(혼자 테스트·오프라인) 좋아요 없이 저장만

export class LikeStrip {
  constructor({ gallery, drawings, palette, canLike, canSave = false }) {
    this.gallery = gallery;
    this.canLike = canLike;
    this.canSave = canSave;
    this.cards = drawings.map((strokes) => this.card(strokes, palette));
    this.root = el('div', { class: 'like-strip' },
      el('div', { class: 'like-title' }, !gallery ? t('preset.title') : canLike ? t('likes.title') : t('likes.titleMine')),
      el('div', { class: 'like-row' }, ...this.cards.map((c) => c.root)),
    );
    if (!gallery) return; // 좋아요 저장소 없음: 프리셋 저장만
    this.load().then(() => this.poll());
    // 익명 로그인을 미리 (2026-12-01 사용자: 눌러도 반응이 조금 느림 — 첫 좋아요 때 로그인부터 하느라 기다렸다)
    if (canLike) this.gallery.warmup?.();
  }

  card(strokes, palette) {
    const n = el('span', { class: 'like-n' }, '…');
    const btn = el('button', {
      class: 'like-btn',
      disabled: true,
      title: this.canLike ? t('likes.like') : t('likes.mine'),
      onclick: () => this.like(c),
    }, '♥ ', n);
    const thumb = buildCutout(strokes, palette, { outline: 8 }).canvas;
    thumb.classList.add('like-thumb');
    const c = { strokes, id: null, count: 0, btn, n, root: el('div', { class: 'like-card' }, thumb, this.gallery ? btn : null, this.canSave ? presetSaveButton(strokes) : null) };
    return c;
  }

  async load() {
    try {
      for (const c of this.cards) c.id = await drawingId(c.strokes);
      const counts = await this.gallery.counts(this.cards.map((c) => c.id));
      for (const c of this.cards) {
        c.count = counts.get(c.id) || 0;
        this.show(c, this.gallery.likedHere(c.id));
      }
    } catch {
      for (const c of this.cards) {
        c.n.textContent = '?';
        c.btn.disabled = !this.canLike || !c.id;
      }
    }
  }

  // 결과 화면이 떠 있는 동안 남이 누른 좋아요를 주기적으로 반영 (화면이 닫히면 멈춤). 내가 방금 올린 수보다 작아지지는 않게
  poll() {
    const sec = GALLERY.pollSec;
    if (!sec || !this.cards.some((c) => c.id)) return;
    let shown = false;
    const tick = async () => {
      if (!this.root.isConnected) {
        if (shown) return; // 결과 화면을 떠남 → 끝
      } else shown = true;
      try {
        const counts = await this.gallery.counts(this.cards.map((c) => c.id));
        for (const c of this.cards) {
          if (!c.id || c.busy) continue;
          const n = counts.get(c.id) || 0;
          if (n > c.count) {
            c.count = n;
            c.n.textContent = String(n);
            c.btn.classList.remove('bump');
            void c.btn.offsetWidth;
            c.btn.classList.add('bump');
          }
        }
      } catch {}
      this.timer = setTimeout(tick, sec * 1000);
    };
    this.timer = setTimeout(tick, sec * 1000);
  }

  show(c, liked) {
    c.n.textContent = String(c.count);
    c.btn.classList.toggle('on', liked);
    c.btn.disabled = !this.canLike || liked;
    if (liked) c.btn.title = t('likes.liked');
  }

  // 누르는 즉시 화면부터 바꾸고(하트·+1), 저장은 뒤에서. 실패하면 되돌리고 알린다 (2026-12-01 반응 속도)
  async like(c) {
    if (!c.id || c.busy) return;
    c.busy = true;
    const before = c.count;
    c.count = before + 1;
    this.show(c, true);
    c.btn.classList.remove('pop');
    void c.btn.offsetWidth; // 같은 효과를 다시 틀기 위해
    c.btn.classList.add('pop');
    try {
      const r = await this.gallery.like(c.id, c.strokes, { known: before });
      c.count = r.already ? before : r.likes ?? before + 1;
      this.show(c, true);
    } catch {
      c.count = before;
      this.show(c, false);
      toast(t('likes.fail'), 'warn');
    }
    c.busy = false;
  }
}
