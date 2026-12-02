import { GalleryError } from './GalleryError.js';
import { FirebaseRest } from '../firebase/FirebaseRest.js';

// Firebase(Firestore + 익명 로그인)를 SDK 없이 REST(fetch)로 쓰는 갤러리 (2026-11-30).
// SDK 를 안 쓰는 이유: 빌드 단계가 없는 게임이라 가볍게, 그리고 Steam 으로 옮길 때 이 파일 하나만 바꾸면 되게.
//
// 저장 모양 (보안 규칙: 저장소 루트 firestore.rules):
//   drawings/{id}             { s: 획 JSON 문자열, v: 1, likes: 정수, at: 처음 저장 시각 }
//   drawings/{id}/likes/{uid} { at: 누른 시각 }   ← 한 사람(익명 uid) 한 번 — 규칙이 막는다
// 좋아요 한 번 = 쓰기 2번(그림 숫자 +1, 내 좋아요 표시) 을 한 묶음(commit)으로. 처음 받는 그림이면 그림 저장도 같은 묶음.
// 읽기는 결과 화면에서 그림 수만큼(batchGet, likes 칸만).

const LIKED_KEY = 'ink.gallery.liked.v1';
const LIKED_MAX = 500;

export class FirestoreGallery extends FirebaseRest {
  // 이 PC 에서 이미 누른 그림 (화면 표시용 — 진짜 막는 건 규칙)
  likedHere(id) {
    return this._liked().includes(id);
  }

  async counts(ids) {
    const out = new Map(ids.map((id) => [id, 0]));
    if (!ids.length) return out;
    const res = await this._call(this.api + ':batchGet', { documents: ids.map((id) => this._doc(id)), mask: { fieldPaths: ['likes'] } });
    for (const r of Array.isArray(res) ? res : []) {
      if (r.found) out.set(r.found.name.split('/').pop(), Number(r.found.fields?.likes?.integerValue || 0));
    }
    return out;
  }

  // 익명 로그인을 미리 해 둔다 (결과 화면이 뜰 때) — 첫 좋아요가 로그인 왕복을 기다리지 않게 (2026-12-01)
  warmup() {
    if (!this._warm) this._warm = this._auth().catch(() => (this._warm = null));
    return this._warm;
  }

  async like(id, strokes, { known = 0 } = {}) {
    const s = JSON.stringify(strokes);
    if (s.length > this.cfg.maxChars) throw new GalleryError('tooBig');
    const auth = await this._auth();
    let isNew = !(known > 0);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await this._call(this.api + ':commit', { writes: this._likeWrites(id, s, auth.uid, isNew) }, auth.idToken);
        this._markLiked(id);
        const tr = res.writeResults?.[0]?.transformResults?.[0];
        return { likes: isNew ? 1 : tr ? Number(tr.integerValue) : null, already: false };
      } catch (e) {
        // 실패 원인 셋 (2026-11-30 실제 서버에서 확인 — 규칙이 조건보다 먼저 봐서 대부분 403 으로 온다):
        //  ① 이미 누른 사람 → 403   ② 새 그림인 줄 알았는데 그 사이 남이 저장 → 403/409   ③ 있는 그림인 줄 알았는데 없음 → 404
        if (e.code !== 'precondition' && e.code !== 'missing' && e.code !== 'denied') throw e;
        if (await this._hasMyLike(id, auth)) {
          this._markLiked(id);
          return { likes: null, already: true };
        }
        if (attempt > 0) throw e; // 뒤집어 봐도 안 되면 진짜 거부
        isNew = !isNew; // ②·③ → 새 그림 ↔ 있는 그림 뒤집어 한 번 더
      }
    }
    throw new GalleryError('unknown', 'retry');
  }

  // ── 쓰기 묶음 ──
  _likeWrites(id, s, uid, isNew) {
    const name = this._doc(id);
    const drawing = isNew
      ? {
          update: { name, fields: { s: { stringValue: s }, v: { integerValue: '1' }, likes: { integerValue: '1' } } },
          updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: false },
        }
      : {
          update: { name, fields: {} },
          updateMask: { fieldPaths: [] },
          updateTransforms: [{ fieldPath: 'likes', increment: { integerValue: '1' } }],
          currentDocument: { exists: true },
        };
    const mine = {
      update: { name: `${name}/likes/${uid}`, fields: {} },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false },
    };
    return [drawing, mine];
  }

  async _hasMyLike(id, auth) {
    try {
      await this._call(`${this.api}/drawings/${id}/likes/${auth.uid}`, null, auth.idToken, 'GET');
      return true;
    } catch (e) {
      if (e.code === 'missing') return false;
      throw e;
    }
  }

  _doc(id) {
    return `${this.root}/drawings/${id}`;
  }

  // ── 이 PC 저장 ──
  _liked() {
    const v = this._read(LIKED_KEY);
    return Array.isArray(v) ? v : [];
  }
  _markLiked(id) {
    this._write(LIKED_KEY, [id, ...this._liked().filter((x) => x !== id)].slice(0, LIKED_MAX));
  }
}
