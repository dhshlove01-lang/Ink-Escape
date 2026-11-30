// 그림(획 목록) → 고정 id (SHA-256 앞 32자리 16진수). 같은 그림이면 어느 PC·어느 판에서나 같은 id → 좋아요가 한 곳에 모인다.
// 브라우저와 Node(시험) 모두 crypto.subtle 을 쓴다.

export function canonicalStrokes(strokes) {
  return JSON.stringify(strokes.map((s) => [s.c, s.w, s.rgb ?? -1, s.p]));
}

export async function drawingId(strokes) {
  const bytes = new TextEncoder().encode(canonicalStrokes(strokes));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
