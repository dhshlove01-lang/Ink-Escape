// AI 술래가 쓰는 미리 만든 몬스터 그림 (2026-11-29). 사람이 술래로 그린 그림을 저장해 두면 그것도 같이 쓴다 (client/state/DrawingStore).
// 형식은 술래 도화지와 같다: 획 { c: 팔레트 번호(1 검정 2 빨강 3 파랑 4 노랑 5 보라), w: 굵기, p: [x, y, x, y, ...] } — 512×512.
// 판정(날개 → 비행, 짧은 가시 → 돌진, 옆·위로 뻗은 긴 팔·촉수 → 원거리)이 그림 모양으로 정해지므로 모양마다 특징을 일부러 넣었다.
// 2026-12-03 부위 판정: 몸 아래로 내려간 가지는 다리(원거리 아님) → 문어 촉수를 옆으로 펼침, 거미는 다리로 기어 옴.
// 그림은 데이터라 숫자가 많다 — 게임 수치가 아니다. tests/ai.test.mjs 가 전부 판정을 통과하는지 본다.

const C = 256; // 도화지 가운데

// 속을 채운 타원: 바깥에서 안으로 고리 획을 겹친다
function blob(cx, cy, rx, ry, c, w = 18) {
  const out = [];
  for (let k = 1; k > 0.05; k -= 0.12) {
    const p = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      p.push(Math.round(cx + Math.cos(a) * rx * k), Math.round(cy + Math.sin(a) * ry * k));
    }
    out.push({ c, w, p });
  }
  return out;
}

// 테두리 선
function ring(cx, cy, rx, ry, c = 1, w = 8) {
  const p = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    p.push(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry));
  }
  return { c, w, p };
}

// 굵은 선 (팔·다리·촉수). 점 목록을 그대로 잇는다
const line = (pts, c, w) => ({ c, w, p: pts.flat().map(Math.round) });

// 끝이 가는 뾰족한 삼각형 (가시·뿔) — 획을 몇 번 겹쳐 속을 채운다
function spike(bx, by, tx, ty, half, c) {
  const out = [];
  const nx = -(ty - by), ny = tx - bx;
  const nl = Math.hypot(nx, ny) || 1;
  for (let s = -1; s <= 1; s += 0.5) {
    out.push(line([[bx + (nx / nl) * half * s, by + (ny / nl) * half * s], [tx, ty]], c, 10));
  }
  return out;
}

// 눈 두 개
const eyes = (cx, cy, gap, r = 10) => [...blob(cx - gap, cy, r, r, 1, 8), ...blob(cx + gap, cy, r, r, 1, 8)];

// 몸 둘레로 가시 n 개
function spikes(cx, cy, r, n, len, c, start = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * Math.PI * 2;
    out.push(...spike(cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85, cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len), 18, c));
  }
  return out;
}

// 물결치는 긴 촉수
function tentacle(x0, y0, ang, len, c, w = 22) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const a = ang + Math.sin(t * Math.PI * 2) * 0.25;
    pts.push([x0 + Math.cos(a) * len * t, y0 + Math.sin(a) * len * t]);
  }
  return line(pts, c, w * (1 - 0.3) + 6);
}

// 위쪽으로 펼친 날개 한 쪽 (side: -1 왼쪽, 1 오른쪽)
function wing(cx, cy, side, span, c) {
  const out = [];
  for (let k = 0; k < 6; k++) {
    const t = k / 5;
    out.push(line([[cx + side * 40, cy - 10], [cx + side * span * (0.6 + 0.4 * t), cy - 110 + t * 60], [cx + side * span, cy - 40 + t * 70]], c, 22));
  }
  return out;
}

export const PRESET_DRAWINGS = [
  // 1. 동글 덩어리 (기본)
  { name: 'blob', strokes: [...blob(C, 280, 120, 105, 2), ring(C, 280, 122, 107), ...eyes(C, 255, 40)] },
  // 2. 박쥐 (날개 → 비행)
  { name: 'bat', strokes: [...blob(C, 300, 80, 70, 5), ...wing(C, 290, -1, 210, 5), ...wing(C, 290, 1, 210, 5), ...eyes(C, 285, 28)] },
  // 3. 가시 공 (가시 → 돌진)
  { name: 'spikeball', strokes: [...blob(C, C, 100, 100, 4), ...spikes(C, C, 100, 8, 70, 1), ...eyes(C, 240, 35)] },
  // 4. 문어 (옆으로 펼친 긴 촉수 → 원거리)
  {
    name: 'octopus',
    strokes: [
      ...blob(C, 170, 95, 85, 3),
      tentacle(175, 200, Math.PI * 1.08, 300, 3),
      tentacle(180, 225, Math.PI * 0.97, 300, 3),
      tentacle(332, 225, Math.PI * 0.03, 300, 3),
      tentacle(337, 200, -Math.PI * 0.08, 300, 3),
      ...eyes(C, 160, 34),
    ],
  },
  // 5. 뿔 악마 (뿔·가시 → 돌진)
  {
    name: 'horned',
    strokes: [
      ...blob(C, 290, 110, 110, 2),
      ...spike(200, 210, 140, 70, 26, 1),
      ...spike(312, 210, 372, 70, 26, 1),
      ...spikes(C, 290, 110, 6, 55, 2, Math.PI * 0.2),
      ...eyes(C, 280, 40, 12),
    ],
  },
  // 6. 유령 (길쭉)
  { name: 'ghost', strokes: [...blob(C, 250, 85, 170, 5), ring(C, 250, 87, 172), ...eyes(C, 200, 30)] },
  // 7. 거미 (다리 8 → 기어 옴)
  {
    name: 'spider',
    strokes: [
      ...blob(C, C, 75, 65, 1),
      ...[-1, 1].flatMap((s) => [0.15, 0.35, 0.55, 0.75].map((t) => line([[C + s * 60, C - 20 + t * 60], [C + s * 160, C - 90 + t * 120], [C + s * 230, C + 30 + t * 90]], 1, 16))),
      ...blob(C - 22, C - 15, 9, 9, 2, 8),
      ...blob(C + 22, C - 15, 9, 9, 2, 8),
    ],
  },
  // 8. 용 (날개 → 비행. 몸의 작은 가시는 짧아서 몸통 일부)
  {
    name: 'dragon',
    strokes: [
      ...blob(C, 310, 95, 80, 4),
      ...wing(C, 300, -1, 200, 2),
      ...wing(C, 300, 1, 200, 2),
      ...spikes(C, 330, 90, 5, 45, 1, Math.PI * 0.25),
      ...eyes(C, 295, 32),
    ],
  },
  // 9. 큰 눈알
  { name: 'eyeball', strokes: [...blob(C, C, 140, 140, 3), ring(C, C, 142, 142), ...blob(C, C, 55, 55, 1, 14), ...blob(C - 15, C - 15, 15, 15, 4, 8)] },
  // 10. 덩치 곰괴물 (크게 — 보스용으로 잘 고른다)
  {
    name: 'brute',
    strokes: [
      ...blob(C, 300, 160, 150, 1),
      ...blob(C - 80, 170, 34, 34, 1),
      ...blob(C + 80, 170, 34, 34, 1),
      ...blob(C, 300, 90, 80, 2),
      ...eyes(C, 250, 55, 14),
    ],
  },
];
