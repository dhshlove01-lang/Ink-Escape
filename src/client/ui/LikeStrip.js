import { el, toast } from './dom.js';
import { t } from '../i18n.js';
import { buildCutout } from '../render/PaperCutout.js';
import { drawingId } from '../../shared/drawingId.js';

// 결과 화면의 "술래 그림 좋아요" 칸 (2026-11-30 사용자: 보스가 그린 그림이 마음에 들면 자율로 좋아요).
// 저장소는 몰라도 된다 — DrawingGallery 인터페이스(src/net/gallery)만 쓴다.
//   drawings  이번 판 술래가 소환한 그림들 [strokes, ...] (중복 없음)
//   canLike   false = 술래 본인 (자기 그림 수만 본다)

export class LikeStrip {
  constructor({ gallery, drawings, palette, canLike }) {
    this.gallery = gallery;
    this.canLike = canLike;
    this.cards = drawings.map((strokes) => this.card(strokes, palette));
    this.root = el('div', { class: 'like-strip' },
      el('div', { class: 'like-title' }, canLike ? t('likes.title') : t('likes.titleMine')),
      el('div', { class: 'like-row' }, ...this.cards.map((c) => c.root)),
    );
    this.load();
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
    const c = { strokes, id: null, count: 0, btn, n, root: el('div', { class: 'like-card' }, thumb, btn) };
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

  show(c, liked) {
    c.n.textContent = String(c.count);
    c.btn.classList.toggle('on', liked);
    c.btn.disabled = !this.canLike || liked;
    if (liked) c.btn.title = t('likes.liked');
  }

  async like(c) {
    if (!c.id || c.busy) return;
    c.busy = true;
    c.btn.disabled = true;
    try {
      const r = await this.gallery.like(c.id, c.strokes, { known: c.count });
      if (!r.already) c.count = r.likes ?? c.count + 1;
      this.show(c, true);
    } catch {
      c.btn.disabled = false;
      toast(t('likes.fail'), 'warn');
    }
    c.busy = false;
  }
}
