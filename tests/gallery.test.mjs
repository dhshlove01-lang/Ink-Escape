import test from 'node:test';
import assert from 'node:assert/strict';
import { drawingId } from '../src/shared/drawingId.js';
import { FirestoreGallery } from '../src/net/gallery/FirestoreGallery.js';
import { createGallery, NullGallery } from '../src/net/gallery/index.js';
import { GALLERY } from '../src/config/gallery.js';

// 그림 좋아요 (2026-11-30). 진짜 Firebase 대신 가짜 fetch 로 요청 모양·흐름만 본다.

const strokes = [{ c: 1, w: 12, p: [10, 10, 50, 60, 90, 20] }];

function memStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

// replies: (url, init) → { status, body }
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

const gallery = (fetch) => new FirestoreGallery({ config: GALLERY, fetch, storage: memStorage(), now: () => 1000 });

test('그림 id: 같은 그림 = 같은 id(32자리 16진수), 다르면 다름', async () => {
  const a = await drawingId(strokes);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(a, await drawingId(JSON.parse(JSON.stringify(strokes))));
  assert.notEqual(a, await drawingId([{ ...strokes[0], c: 2 }]));
});

test('좋아요 수 읽기: batchGet 결과 → 없는 그림은 0', async () => {
  const f = fakeFetch(() => ({ status: 200, body: [
    { found: { name: 'projects/ink-escape/databases/(default)/documents/drawings/aaa', fields: { likes: { integerValue: '3' } } } },
    { missing: 'projects/ink-escape/databases/(default)/documents/drawings/bbb' },
  ] }));
  const m = await gallery(f).counts(['aaa', 'bbb']);
  assert.equal(m.get('aaa'), 3);
  assert.equal(m.get('bbb'), 0);
  assert.ok(f.calls[0].url.endsWith(':batchGet'));
  assert.deepEqual(f.calls[0].body.mask, { fieldPaths: ['likes'] });
});

test('새 그림 좋아요: 익명 로그인 → 그림 저장(likes 1) + 내 좋아요 한 묶음, 다음엔 토큰 재사용', async () => {
  const f = fakeFetch((url) => url.includes('accounts:signUp')
    ? { status: 200, body: { idToken: 'tok', refreshToken: 'ref', localId: 'u1', expiresIn: '3600' } }
    : { status: 200, body: { writeResults: [{}, {}] } });
  const g = gallery(f);
  const r = await g.like('abc', strokes, { known: 0 });
  assert.deepEqual(r, { likes: 1, already: false });
  const commit = f.calls[1];
  assert.ok(commit.url.endsWith(':commit'));
  assert.equal(commit.init.headers.Authorization, 'Bearer tok');
  const [draw, mine] = commit.body.writes;
  assert.deepEqual(draw.currentDocument, { exists: false });
  assert.equal(draw.update.fields.likes.integerValue, '1');
  assert.equal(draw.update.fields.s.stringValue, JSON.stringify(strokes));
  assert.ok(mine.update.name.endsWith('/drawings/abc/likes/u1'));
  assert.deepEqual(mine.currentDocument, { exists: false });
  assert.equal(g.likedHere('abc'), true);
  await g.like('def', strokes, { known: 2 });
  assert.equal(f.calls.filter((c) => c.url.includes('signUp')).length, 1, '로그인은 한 번만');
});

test('있는 그림 좋아요: likes +1 (돌려받은 값), 그 사이 그림이 없어졌으면 새 그림으로 다시', async () => {
  let n = 0;
  const f = fakeFetch((url) => {
    if (url.includes('signUp')) return { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } };
    if (url.includes('/likes/u')) return { status: 404, body: { error: { status: 'NOT_FOUND' } } };
    n++;
    return n === 1 ? { status: 404, body: { error: { status: 'NOT_FOUND' } } } : { status: 200, body: { writeResults: [{}, {}] } };
  });
  const r = await gallery(f).like('abc', strokes, { known: 5 });
  assert.deepEqual(r, { likes: 1, already: false }, '두 번째 시도는 새 그림 저장');
  const commits = f.calls.filter((c) => c.url.endsWith(':commit'));
  assert.equal(commits[0].body.writes[0].updateTransforms[0].increment.integerValue, '1');
  assert.deepEqual(commits[1].body.writes[0].currentDocument, { exists: false });

  const f2 = fakeFetch((url) => url.includes('signUp')
    ? { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } }
    : { status: 200, body: { writeResults: [{ transformResults: [{ integerValue: '8' }] }, {}] } });
  assert.deepEqual(await gallery(f2).like('abc', strokes, { known: 7 }), { likes: 8, already: false });
});

test('이미 누른 그림: 규칙이 막으면 already, 너무 큰 그림은 tooBig, 설정 없으면 NullGallery', async () => {
  const f = fakeFetch((url) => {
    if (url.includes('signUp')) return { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } };
    if (url.includes('/likes/u')) return { status: 200, body: { name: 'x' } };
    return { status: 409, body: { error: { status: 'ALREADY_EXISTS' } } };
  });
  assert.deepEqual(await gallery(f).like('abc', strokes, { known: 3 }), { likes: null, already: true });
  // 실제 Firebase 는 이미 누른 사람을 규칙으로 막아 403 을 준다 → 그래도 already
  const f403 = fakeFetch((url) => {
    if (url.includes('signUp')) return { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } };
    if (url.includes('/likes/u')) return { status: 200, body: { name: 'x' } };
    return { status: 403, body: { error: { status: 'PERMISSION_DENIED' } } };
  });
  assert.deepEqual(await gallery(f403).like('abc', strokes, { known: 3 }), { likes: null, already: true });
  // 새 그림인 줄 알았는데 남이 먼저 저장 → 403 → 있는 그림 +1 로 다시 (실제 서버 동작)
  let k = 0;
  const fRace = fakeFetch((url) => {
    if (url.includes('signUp')) return { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } };
    if (url.includes('/likes/u')) return { status: 404, body: { error: { status: 'NOT_FOUND' } } };
    return ++k === 1 ? { status: 403, body: { error: { status: 'PERMISSION_DENIED' } } } : { status: 200, body: { writeResults: [{ transformResults: [{ integerValue: '2' }] }, {}] } };
  });
  assert.deepEqual(await gallery(fRace).like('abc', strokes, { known: 0 }), { likes: 2, already: false });
  // 뒤집어도 403 = 진짜 거부 → 실패
  const fDeny = fakeFetch((url) => {
    if (url.includes('signUp')) return { status: 200, body: { idToken: 't', refreshToken: 'r', localId: 'u', expiresIn: '3600' } };
    if (url.includes('/likes/u')) return { status: 404, body: { error: { status: 'NOT_FOUND' } } };
    return { status: 403, body: { error: { status: 'PERMISSION_DENIED' } } };
  });
  await assert.rejects(gallery(fDeny).like('abc', strokes, { known: 3 }), (e) => e.code === 'denied');
  const huge = [{ c: 1, w: 12, p: Array(60000).fill(123) }];
  await assert.rejects(gallery(f).like('abc', huge), (e) => e.code === 'tooBig');
  assert.ok(createGallery({ provider: 'none' }) instanceof NullGallery);
  assert.ok(createGallery(null) instanceof NullGallery);
  assert.equal(createGallery(GALLERY).available, true);
});
