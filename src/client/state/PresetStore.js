import { canonicalStrokes } from '../../shared/drawingId.js';

// 내 그림 프리셋 (2026-12-02 사용자): 술래가 그린 그림을 8칸에 모아 두고 다른 판에서 다시 쓴다.
// 같은 그림 = 같은 그림 id(shared/drawingId.js) → 다른 판에서 다시 소환해도 좋아요가 한 곳에 쌓인다.
// - 결과 화면에서 내 그림마다 "프리셋에 저장" → 여기 add
// - "내 프리셋" 창: 삭제·순서 바꾸기·"시작할 때 넣기"(최대 PICK_MAX 장 → 경기 시작 때 재소환 칸에)
// 지금은 이 PC 에만 저장(localStorage). Steam 으로 옮길 때는 같은 함수 이름으로 서버(클라우드 저장)에 붙인다 (HANDOFF Steam 체크리스트).
// 잉크는 프리셋이라도 똑같이 든다 (사용자) — 여기서는 그림만 다룬다.

export const PRESET_MAX = 8;
export const PICK_MAX = 3; // 재소환 칸 수와 같다
const KEY = 'ink.presets.v1';

// [{ strokes, pick?: true }] — 앞에서부터 칸 순서 (빈칸 없음)
function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((e) => Array.isArray(e?.strokes) && e.strokes.length).slice(0, PRESET_MAX) : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false; // 저장소가 막혔거나 가득 참
  }
}

const same = (a, b) => canonicalStrokes(a) === canonicalStrokes(b);

export const PresetStore = {
  list() {
    return read();
  },

  has(strokes) {
    return read().some((e) => same(e.strokes, strokes));
  },

  /** 맨 뒤 빈칸에 넣는다. 결과: 'ok' | 'dup' | 'full' | 'fail' */
  add(strokes) {
    if (!Array.isArray(strokes) || !strokes.length) return 'fail';
    const list = read();
    if (list.some((e) => same(e.strokes, strokes))) return 'dup';
    if (list.length >= PRESET_MAX) return 'full';
    list.push({ strokes });
    return write(list) ? 'ok' : 'fail';
  },

  remove(i) {
    const list = read();
    list.splice(i, 1);
    write(list);
  },

  /** i 번째를 j 자리로 */
  move(i, j) {
    const list = read();
    if (j < 0 || j >= list.length || i === j) return;
    const [e] = list.splice(i, 1);
    list.splice(j, 0, e);
    write(list);
  },

  /** "시작할 때 넣기" 켜고 끄기. 이미 PICK_MAX 장이면 false */
  togglePick(i) {
    const list = read();
    const e = list[i];
    if (!e) return false;
    if (!e.pick && list.filter((x) => x.pick).length >= PICK_MAX) return false;
    e.pick = !e.pick;
    write(list);
    return true;
  },

  /** 경기 시작 때 재소환 칸에 넣을 그림들 (칸 순서대로, 최대 PICK_MAX) */
  picked() {
    return read().filter((e) => e.pick).slice(0, PICK_MAX).map((e) => e.strokes);
  },
};
