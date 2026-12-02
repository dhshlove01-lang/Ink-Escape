import { GalleryError } from '../gallery/GalleryError.js';

// Firebase(Firestore REST + 익명 로그인)를 SDK 없이 fetch 로 쓰는 공통 바탕 (2026-12-02 FirestoreGallery 에서 빼냄 —
// 좋아요 갤러리와 방 목록(FirestoreRooms)이 같은 로그인·요청을 같이 쓴다). 실패는 GalleryError(code) 로 던진다.

const AUTH_KEY = 'ink.gallery.auth.v1'; // (이름은 예전 그대로 — 이미 로그인한 익명 계정을 그대로 쓰게)

export class FirebaseRest {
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

  // 저장된 로그인 (창이 닫히는 중처럼 기다릴 수 없을 때 — 만료됐을 수도 있음)
  _cachedAuth() {
    return this._read(AUTH_KEY);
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
