import { FirebaseRest } from '../firebase/FirebaseRest.js';

// 방 목록 (2026-12-02 사용자: "참가하기 = 모든 방 목록, 비공개방은 자물쇠 → 코드 입력, 새로고침").
// PeerJS 공개 서버는 방 목록을 주지 않아서, 방장이 Firestore 에 자기 방을 올려 두고 찾는 사람이 읽는다.
// 사용자 결정: 주기적으로 갱신하지 않는다 — 바뀔 때만 쓴다(만들기·인원·맵·시작·끝) + 방장이 나가면 지운다.
//   방장 PC 가 갑자기 꺼져 지우지 못한 방은: 목록에서 눌러 안 열리면 그 사람이 지우고(규칙상 누구나 지울 수 있음),
//   ROOM_TTL 이 지난 방은 목록에서 숨긴다.
//
// 저장 모양 rooms/{id} (규칙: 저장소 루트 firestore.rules):
//   o 방장 익명 uid · n 방 이름 · c 방 코드(비공개면 '') · p 비공개 · h 방장 이름 · m 맵 · k 인원 · x 최대 인원 · s 'lobby'|'playing'
//   at 만든 시각 · u 마지막으로 바뀐 시각 (둘 다 서버 시각)
// 공개방 id = 방 코드, 비공개방 id = 무작위 (목록에 코드가 드러나지 않게)

export const ROOM_TTL_MS = 12 * 3600 * 1000;

export class FirestoreRooms extends FirebaseRest {
  constructor(opts) {
    super(opts);
    this.mine = null; // { id, created }
  }

  /** 내 방을 올리거나 고친다. room = { code, name, priv, host, map, count, max, playing } */
  async publish(room) {
    const auth = await this._auth();
    if (!this.mine) this.mine = { id: room.priv ? 'p' + randomHex(16) : room.code, created: false };
    const mine = this.mine; // 올리는 사이에 remove·release 로 this.mine 이 비워질 수 있다
    const id = mine.id;
    const fields = {
      o: { stringValue: auth.uid },
      n: { stringValue: String(room.name || '').slice(0, 40) },
      c: { stringValue: room.priv ? '' : String(room.code || '') },
      p: { booleanValue: !!room.priv },
      h: { stringValue: String(room.host || '').slice(0, 24) },
      m: { stringValue: String(room.map || '') },
      k: { integerValue: String(room.count | 0) },
      x: { integerValue: String(room.max | 0) },
      s: { stringValue: room.playing ? 'playing' : 'lobby' },
    };
    const name = `${this.root}/rooms/${id}`;
    const write = mine.created
      ? { update: { name, fields }, updateMask: { fieldPaths: Object.keys(fields) }, updateTransforms: [{ fieldPath: 'u', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: true } }
      : { update: { name, fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }, { fieldPath: 'u', setToServerValue: 'REQUEST_TIME' }] };
    await this._call(this.api + ':commit', { writes: [write] }, auth.idToken);
    mine.created = true;
    return id;
  }

  /** 내 방을 목록에서 뺀다. keepalive: 창을 닫는 중(beforeunload·pagehide)에도 요청이 끝까지 가게 */
  async remove({ keepalive = false } = {}) {
    const mine = this.mine;
    this.mine = null;
    if (!mine?.created) return;
    const saved = this._cachedAuth();
    if (keepalive) {
      // 창이 닫히는 중엔 로그인 왕복을 기다릴 수 없다 — 저장된 토큰으로 바로
      if (!saved?.idToken) return;
      try {
        this.fetch(`${this.api}/rooms/${mine.id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + saved.idToken }, keepalive: true });
      } catch {}
      return;
    }
    await this.forget(mine.id);
  }

  /** 내 방을 목록에 둔 채 손을 뗀다 — 방장이 바뀌어 새 방장이 이어 올린다 (2026-12-03) */
  release() {
    this.mine = null;
  }

  /** 안 열리는 방(방장 PC 가 꺼짐)을 목록에서 지운다 — 누구나 */
  async forget(id) {
    const auth = await this._auth();
    try {
      await this._call(`${this.api}/rooms/${id}`, null, auth.idToken, 'DELETE');
    } catch (e) {
      if (e.code !== 'missing') throw e;
    }
  }

  /** 방 목록: 대기 중 방 최신순 → 게임 중 방(맨 아래) */
  async list() {
    const res = await this._call(`${this.api}/rooms?pageSize=100`, null, null, 'GET');
    const now = this.now();
    const rooms = (res.documents || []).map(parseRoom).filter((r) => r && now - r.u < ROOM_TTL_MS);
    return sortRooms(rooms);
  }
}

export function sortRooms(rooms) {
  return [...rooms].sort((a, b) => (a.playing - b.playing) || b.at - a.at);
}

function parseRoom(doc) {
  const f = doc.fields || {};
  const str = (k) => f[k]?.stringValue ?? '';
  const int = (k) => Number(f[k]?.integerValue ?? 0);
  const time = (k) => Date.parse(f[k]?.timestampValue || '') || 0;
  if (!f.o) return null;
  return {
    id: doc.name.split('/').pop(),
    name: str('n'),
    code: str('c') || null,
    priv: !!f.p?.booleanValue,
    host: str('h'),
    map: str('m'),
    count: int('k'),
    max: int('x'),
    playing: str('s') === 'playing',
    at: time('at'),
    u: time('u'),
  };
}

function randomHex(n) {
  const b = new Uint8Array(Math.ceil(n / 2));
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, n);
}
