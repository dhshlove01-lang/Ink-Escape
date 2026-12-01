// 큰 메시지 나눠 보내기 (2026-12-01 사용자: "술래가 색을 많이 쓰면 자꾸 튕김").
// PeerJS 의 json 연결은 메시지 하나가 16300 바이트를 넘으면 "Message too big" 오류를 내고, 그 오류에 연결이 끊겼다.
// 색을 많이 쓴 그림(획이 잘게 쪼개짐)·그 그림을 담은 소환 알림이 이 크기를 넘는다 → 글자로 바꾼 뒤 조각으로 보내고 받는 쪽에서 합친다.
// 통신 수단과 무관한 순수 함수라 Steam 판에서도 그대로 쓸 수 있다 (크기 한계만 다름).

export const CHUNK_BYTES = 12000; // 한 조각 최대 바이트 (PeerJS 한계 16300 보다 넉넉히 작게 — 감싸는 글자 몫)
const MARK = '__ck'; // 조각 표시 키

let nextId = 1;
const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
const byteLen = (s) => (encoder ? encoder.encode(s).length : s.length * 3);

/** 보낼 메시지 → 그대로 보낼 목록 (작으면 원래 메시지 하나, 크면 조각들) */
export function splitMessage(msg, maxBytes = CHUNK_BYTES) {
  const text = JSON.stringify(msg);
  if (byteLen(text) <= maxBytes) return [msg];
  // 글자 수로 자른다: 한 글자 최대 3바이트(한글)로 잡아 조각이 maxBytes 를 넘지 않게
  const step = Math.max(1, Math.floor(maxBytes / 3));
  const n = Math.ceil(text.length / step);
  const id = nextId++;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ [MARK]: id, i, n, s: text.slice(i * step, (i + 1) * step) });
  return out;
}

/** 받는 쪽: 조각이면 모았다가 다 오면 원래 메시지를, 아직이면 null. 조각이 아니면 그대로 */
export class Reassembler {
  constructor() {
    this.parts = new Map(); // id → { n, got, list }
  }

  push(d) {
    if (!d || typeof d !== 'object' || d[MARK] === undefined) return d;
    let e = this.parts.get(d[MARK]);
    if (!e) this.parts.set(d[MARK], (e = { n: d.n, got: 0, list: new Array(d.n) }));
    if (e.list[d.i] === undefined) {
      e.list[d.i] = d.s;
      e.got++;
    }
    if (e.got < e.n) return null;
    this.parts.delete(d[MARK]);
    try {
      return JSON.parse(e.list.join(''));
    } catch {
      return null;
    }
  }
}
