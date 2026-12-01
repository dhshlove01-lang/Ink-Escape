import test from 'node:test';
import assert from 'node:assert/strict';
import { splitMessage, Reassembler, CHUNK_BYTES } from '../src/net/chunks.js';

// 2026-12-01 사용자: 술래가 색을 많이 쓰면 튕김 — PeerJS json 연결은 16300 바이트 넘는 메시지에서 오류 → 연결이 끊겼다
const PEERJS_LIMIT = 16300;
const bytes = (m) => new TextEncoder().encode(JSON.stringify(m)).length;

test('큰 메시지: 16KB 넘는 그림은 조각으로 나뉘고, 받는 쪽에서 그대로 합쳐진다', () => {
  // 색을 자주 바꾼 그림: 획 300개 × 점 60개 (자유 색 rgb 포함)
  const strokes = Array.from({ length: 300 }, (_, k) => ({ c: k % 5, w: 12, rgb: (k * 99991) & 0xffffff, p: Array.from({ length: 60 }, (_, i) => (k * 7 + i * 13) % 512) }));
  const msg = { t: 'spawn', strokes, x: 12.5, z: 40.25, note: '한글 이름 술래' };
  assert.ok(bytes(msg) > PEERJS_LIMIT, '이 그림은 예전엔 끊기던 크기');
  const parts = splitMessage(msg);
  assert.ok(parts.length > 1);
  for (const p of parts) assert.ok(bytes(p) < PEERJS_LIMIT, `조각 ${bytes(p)} 바이트`);
  const r = new Reassembler();
  let out = null;
  // 순서가 섞여 와도 합쳐진다
  for (const p of [...parts].reverse()) {
    const got = r.push(p);
    if (got !== null) out = got;
  }
  assert.deepEqual(out, msg);
});

test('작은 메시지는 그대로 한 번에 (조각 표시 없음)', () => {
  const msg = { t: 'input', x: 1, z: 2 };
  assert.deepEqual(splitMessage(msg), [msg]);
  assert.deepEqual(new Reassembler().push(msg), msg);
  assert.ok(CHUNK_BYTES < PEERJS_LIMIT);
});
