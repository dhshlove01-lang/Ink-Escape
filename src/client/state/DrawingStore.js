// 사람이 술래로 그려 소환에 성공한 그림을 이 PC 에 저장한다 (2026-11-29 사용자: AI 술래가 내 그림도 쓰게).
// 방장 PC 의 AI 술래가 이 목록을 같이 쓴다 (main.js → GameServer.savedDrawings). 브라우저 저장소가 막혀 있으면 조용히 건너뛴다.

const KEY = 'ink.drawings.v1';
const MAX = 30; // 최근 그림만 (오래된 것부터 밀려난다)

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

// 같은 그림을 여러 번 저장하지 않게 대충 비교할 지문
const sig = (strokes) => strokes.length + ':' + strokes.reduce((n, s) => n + s.p.length, 0) + ':' + (strokes[0]?.p.slice(0, 6).join(',') || '');

export const DrawingStore = {
  load() {
    return read();
  },
  save(strokes) {
    if (!Array.isArray(strokes) || !strokes.length) return;
    const list = read();
    const k = sig(strokes);
    const next = [strokes, ...list.filter((s) => sig(s) !== k)].slice(0, MAX);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  },
};
