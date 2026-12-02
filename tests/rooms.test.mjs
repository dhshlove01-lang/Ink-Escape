import test from 'node:test';
import assert from 'node:assert/strict';
import { FirestoreRooms, sortRooms } from '../src/net/rooms/FirestoreRooms.js';
import { createRooms, NullRooms } from '../src/net/rooms/index.js';
import { GALLERY } from '../src/config/gallery.js';

// 방 목록 (2026-12-02). 진짜 Firebase 대신 가짜 fetch 로 요청 모양·흐름만 본다.

function memStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}
function fakeFetch(replies) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, init, body: init.body && init.body.startsWith('{') ? JSON.parse(init.body) : init.body });
    const r = replies(url, init, calls.length);
    return { ok: r.status < 300, status: r.status, json: async () => r.body };
  };
  fn.calls = calls;
  return fn;
}
const signUp = (url) => url.includes('accounts:signUp') && { status: 200, body: { idToken: 'T', refreshToken: 'R', localId: 'U1', expiresIn: '3600' } };
const rooms = (fetch, now = 1e12) => new FirestoreRooms({ config: GALLERY, fetch, storage: memStorage(), now: () => now });
const room = { code: 'ABCDE', name: '내 방', priv: false, host: '토끼', map: 'maze', count: 1, max: 5, playing: false };

test('방 올리기: 처음엔 만들기(at·u 서버 시각), 다음부턴 고치기(at 그대로) · 공개방 id = 방 코드', async () => {
  const f = fakeFetch((url) => signUp(url) || { status: 200, body: {} });
  const r = rooms(f);
  assert.equal(await r.publish(room), 'ABCDE');
  const first = f.calls.find((c) => c.url.endsWith(':commit')).body.writes[0];
  assert.match(first.update.name, /rooms\/ABCDE$/);
  assert.equal(first.update.fields.o.stringValue, 'U1');
  assert.equal(first.update.fields.c.stringValue, 'ABCDE');
  assert.deepEqual(first.updateTransforms.map((t) => t.fieldPath), ['at', 'u']);
  await r.publish({ ...room, count: 3, playing: true });
  const second = f.calls.filter((c) => c.url.endsWith(':commit'))[1].body.writes[0];
  assert.deepEqual(second.updateTransforms.map((t) => t.fieldPath), ['u']);
  assert.ok(!second.updateMask.fieldPaths.includes('at'));
  assert.equal(second.update.fields.s.stringValue, 'playing');
  assert.equal(second.update.fields.k.integerValue, '3');
});

test('비공개방: 목록에 코드가 안 나가고 id 도 무작위', async () => {
  const f = fakeFetch((url) => signUp(url) || { status: 200, body: {} });
  const id = await rooms(f).publish({ ...room, priv: true });
  assert.notEqual(id, 'ABCDE');
  const w = f.calls.find((c) => c.url.endsWith(':commit')).body.writes[0];
  assert.equal(w.update.fields.c.stringValue, '');
  assert.equal(w.update.fields.p.booleanValue, true);
});

test('목록: 대기 중 방 최신순 → 게임 중 방은 맨 아래, 오래된 방(12시간)은 숨김', async () => {
  const now = Date.parse('2026-12-02T12:00:00Z');
  const doc = (id, s, at, extra = {}) => ({
    name: `projects/ink-escape/databases/(default)/documents/rooms/${id}`,
    fields: { o: { stringValue: 'x' }, n: { stringValue: id }, c: { stringValue: id }, p: { booleanValue: false }, s: { stringValue: s },
      k: { integerValue: '2' }, x: { integerValue: '5' }, at: { timestampValue: at }, u: { timestampValue: at }, ...extra },
  });
  const f = fakeFetch(() => ({ status: 200, body: { documents: [
    doc('OLD', 'lobby', '2026-12-01T10:00:00Z'),
    doc('PLAY', 'playing', '2026-12-02T11:59:00Z'),
    doc('A', 'lobby', '2026-12-02T11:00:00Z'),
    doc('B', 'lobby', '2026-12-02T11:30:00Z'),
  ] } }));
  const list = await rooms(f, now).list();
  assert.deepEqual(list.map((r) => r.id), ['B', 'A', 'PLAY']);
  assert.equal(list[2].playing, true);
  assert.equal(list[0].count, 2);
  assert.deepEqual(sortRooms([{ playing: true, at: 9 }, { playing: false, at: 1 }]).map((r) => r.at), [1, 9]);
});

test('나가기: 올린 방만 지움 · 창 닫는 중엔 저장된 토큰으로 keepalive DELETE', async () => {
  const f = fakeFetch((url) => signUp(url) || { status: 200, body: {} });
  const r = rooms(f);
  await r.remove(); // 올린 적 없음 → 요청 없음
  assert.equal(f.calls.length, 0);
  await r.publish(room);
  await r.remove({ keepalive: true });
  const del = f.calls.at(-1);
  assert.equal(del.init.method, 'DELETE');
  assert.equal(del.init.keepalive, true);
  assert.match(del.url, /rooms\/ABCDE$/);
});

test('설정 없으면 NullRooms', () => {
  assert.ok(createRooms({ provider: 'none' }) instanceof NullRooms);
  assert.equal(createRooms(GALLERY).available, true);
});
