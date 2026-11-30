import { GalleryError } from './GalleryError.js';

// Firebase(Firestore + 익명 로그인)를 SDK 없이 REST(fetch)로 쓰는 갤러리 (2026-11-30).
// SDK 를 안 쓰는 이유: 빌드 단계가 없는 게임이라 가볍게, 그리고 Steam 으로 옮길 때 이 파일 하나만 바꾸면 되게.
//
// 저장 모양 (보안 규칙: 저장소 루트 firestore.rules):
//   drawings/{id}             { s: 획 JSON 문자열, v: 1, likes: 정수, at: 처음 저장 시각 }
//   drawings/{id}/likes/{uid} { at: 누른 시각 }   ← 한 사람(익명 uid) 한 번 — 규칙이 막는다
// 좋아요 한 번 = 쓰기 2번(그림 숫자 +1, 내 좋아요 표시) 을 한 묶음(commit)으로. 처음 받는 그림이면 그림 저장도 같은 묶음.
// 읽기는 결과 화면에서 그림 수만큼(batchGet, likes 칸만).

const AUTH_KEY = 'ink.gallery.auth.v1';
const LIKED_KEY = 'ink.gallery.liked.v1';
const LIKED_MAX = 500;

export class FirestoreGallery {
  constructor({ config, fetch = globalThis.fetch?.bind(globalThis), storage = defaultStorage(), now = () => Date.now() }) {
    this.cfg = config;
    this.fb = config.firebase;
    this.fetch = fetch;
    this.storage = storage;
    this.now = now;
    this.root = `projects/${this.fb.projectId}/databases/(default)/documents`;
    this.api = `https://firestore.googleapis.com/v1/${this.root}`;
  }

  get available() {
    return !!(this.fetch && this.fb?.apiKey && this.fb?.projectId);
  }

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

  // ── 익명 로그인 (토큰은 이 PC 에 저장, 1시간마다 새로 받기) ──
  async _auth() {
    const saved = this._read(AUTH_KEY);
    if (saved?.idToken && saved.exp - 60_000 > this.now()) return saved;
    if (saved?.refreshToken) {
      try {
        const r = await this._raw(`https://securetoken.googleapis.com/v1/token?key=${this.fb.apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(saved.refreshToken),
        });
        return this._saveAuth({ idToken: r.id_token, refreshToken: r.refresh_token, uid: r.user_id, expiresIn: r.expires_in });
      } catch {
        // 계정이 정리됐거나(30일 자동 정리) 토큰이 깨짐 → 새 익명 계정
      }
    }
    const r = await this._raw(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${this.fb.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    });
    return this._saveAuth({ idToken: r.idToken, refreshToken: r.refreshToken, uid: r.localId, expiresIn: r.expiresIn });
  }

  _saveAuth({ idToken, refreshToken, uid, expiresIn }) {
    const a = { idToken, refreshToken, uid, exp: this.now() + Number(expiresIn || 3600) * 1000 };
    this._write(AUTH_KEY, a);
    return a;
  }

  // ── 요청 ──
  _call(url, body, token, method = 'POST') {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return this._raw(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  }

  async _raw(url, init) {
    let res;
    try {
      res = await this.fetch(url, init);
    } catch (e) {
      throw new GalleryError('network', e?.message || '');
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const err = (Array.isArray(data) ? data[0] : data)?.error || {};
    const st = String(err.status || '');
    const code = res.status === 404 || st === 'NOT_FOUND' ? 'missing'
      : st === 'FAILED_PRECONDITION' || st === 'ALREADY_EXISTS' || res.status === 409 ? 'precondition'
      : res.status === 403 || st === 'PERMISSION_DENIED' ? 'denied'
      : 'unknown';
    throw new GalleryError(code, err.message || String(res.status));
  }

  // ── 이 PC 저장 ──
  _liked() {
    const v = this._read(LIKED_KEY);
    return Array.isArray(v) ? v : [];
  }
  _markLiked(id) {
    this._write(LIKED_KEY, [id, ...this._liked().filter((x) => x !== id)].slice(0, LIKED_MAX));
  }
  _read(k) {
    try {
      return JSON.parse(this.storage?.getItem(k) || 'null');
    } catch {
      return null;
    }
  }
  _write(k, v) {
    try {
      this.storage?.setItem(k, JSON.stringify(v));
    } catch {}
  }
}

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}
