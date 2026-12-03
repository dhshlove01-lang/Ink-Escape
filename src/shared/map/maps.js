import { GameMap, CELL, TILE } from './GameMap.js';

// 소품 부딪힘 모양 (2026-12-03 사용자 "모든 오브젝트 보이지 않는 벽을 모양에 맞추기" → 답: 모델을 재서 단순 도형으로).
//  모델(config/models.js 크기)을 ry=0 으로 놓고 몸 높이(발 0.05~1.8m)에 걸치는 부분의 바닥 자취를 소품 좌표로 잰 값.
//  r = 원(둘레가 고른 것), hx·hz = 상자(네모나거나 한쪽으로 긴 것 — ry 따라 돈다). 다시 재기: tools/measure_props.cjs (모델을 바꾸면 다시 잰다).
const SOLID = {
  barrel: { r: 0.53 },                 // 지름 1.06
  crate: { hx: 0.53, hz: 0.53 },       // 1.05 × 1.06
  candelabra: { r: 0.45 },             // 팔 끝 0.52, 사이는 0.3 안팎 → 가운데쯤
  standard: { hx: 0.54, hz: 0.1 },     // 얇은 깃발 천 1.06 × 0.14 (예전 원 r0.2 → 천 옆을 지나감)
  treasure: { hx: 0.73, hz: 0.78 },    // 네모난 보물 더미 1.44 × 1.54 (예전 원 → 모서리가 비었음)
  statue: { hx: 0.65, hz: 0.58 },      // 문지기 석상 1.73 × 1.16 — 넓은 건 등 뒤 모서리뿐. 더 넓히면 보스(반지름 1.6)가 왕좌의 방 입구를 못 지나 1.3 (예전 1.1)
  armor: { hx: 0.58, hz: 0.48 },       // 갑옷 1.16 × 0.94
  bigstatue: { hx: 2.7, hz: 2.7 },     // 미로 거대 석상 받침 5.4 × 5.4
  statuehead: { r: 1.5 },              // 쓰러진 머리 1.2~1.7 (한쪽으로 치우침 → 가운데 원)
  skulls: { r: 1.3 },                  // 1.2~1.4
  chainpile: { r: 1.1 },               // 1.0~1.2
  tombstone: { hx: 0.93, hz: 0.6 },    // 1.86 × 1.18
  coffin: { hx: 1.7, hz: 0.96 },       // 3.4 × 1.92
  rockpile: { r: 1.9 },                // 울퉁불퉁 1.3~2.6
  signpost: { r: 0.95 },               // 받침 돌·팻말 0.85~1.15 (예전 r0.55 → 팻말을 뚫음)
  boneflag: { hx: 0.85, hz: 0.34 },    // 깃발 천 1.7 × 0.7
  stool: { hx: 0.76, hz: 0.76 },       // 미술실 의자 다리 네 귀 1.5 × 1.5 (예전 원 r0.95 → 다리 사이 옆이 넘쳤음)
};

// 맵 정의. 새 맵은 builder 하나를 MAPS 에 더하면 된다.
// 맵 1 "낙서 지하감옥" (3×3 방 구조) · 맵 2 "대마왕의 궁전" (원통 홀) — 지금 경기 맵은 궁전

function buildDungeon() {
  const W = 45, H = 35;
  const cells = new Uint8Array(W * H).fill(TILE.WALL);
  const carve = (x, y, w, h, t = TILE.FLOOR) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) cells[yy * W + xx] = t;
  };
  const colX = [2, 16, 32], colW = [11, 13, 11];
  const rowY = [2, 13, 24], rowH = 9;

  const roomCenters = [];
  const rooms = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      carve(colX[c], rowY[r], colW[c], rowH);
      roomCenters.push({ x: (colX[c] + colW[c] / 2) * CELL, z: (rowY[r] + rowH / 2) * CELL });
      rooms.push({ x0: colX[c] * CELL, z0: rowY[r] * CELL, x1: (colX[c] + colW[c]) * CELL, z1: (rowY[r] + rowH) * CELL });
    }
  }
  // 가로 연결 (모두)
  for (let r = 0; r < 3; r++) {
    carve(13, rowY[r] + 2, 3, 5);
    carve(29, rowY[r] + 2, 3, 5);
  }
  // 세로 연결 (일부만 → 돌아가는 길이 생김)
  const vlink = (c, r) => carve(colX[c] + Math.floor((colW[c] - 5) / 2), rowY[r] + rowH, 5, rowY[r + 1] - (rowY[r] + rowH));
  vlink(1, 0);
  vlink(1, 1);
  vlink(0, 1);
  vlink(2, 0);

  // 기둥
  const pillar = (x, y) => (cells[y * W + x] = TILE.PILLAR);
  const hall = { x: colX[1], y: rowY[1] };
  [[3, 2], [9, 2], [3, 6], [9, 6]].forEach(([dx, dy]) => pillar(hall.x + dx, hall.y + dy));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 1 && c === 1) continue;
      const x0 = colX[c], y0 = rowY[r];
      if ((r + c) % 2 === 0) {
        pillar(x0 + 3, y0 + 3);
        pillar(x0 + colW[c] - 4, y0 + 5);
      } else {
        pillar(x0 + Math.floor(colW[c] / 2), y0 + 4);
      }
    }
  }

  // 탈출 문 후보 3곳 (바깥 벽)
  const doors = [];
  const door = (name, list, dir) => {
    list.forEach(([x, y]) => (cells[y * W + x] = TILE.DOOR));
    const cx = list.reduce((s, c) => s + c[0], 0) / list.length;
    const cy = list.reduce((s, c) => s + c[1], 0) / list.length;
    doors.push({ name, cells: list, center: { x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL }, dir });
  };
  const nx = colX[1] + Math.floor(colW[1] / 2);
  door('door.north', [[nx - 1, 0], [nx, 0], [nx + 1, 0], [nx - 1, 1], [nx, 1], [nx + 1, 1]], { x: 0, z: -1 });
  const wy = rowY[1] + Math.floor(rowH / 2);
  door('door.west', [[0, wy - 1], [0, wy], [0, wy + 1], [1, wy - 1], [1, wy], [1, wy + 1]], { x: -1, z: 0 });
  door('door.east', [[W - 1, wy - 1], [W - 1, wy], [W - 1, wy + 1], [W - 2, wy - 1], [W - 2, wy], [W - 2, wy + 1]], { x: 1, z: 0 });

  // 횃불: 각 방의 위·아래 벽에 하나씩. 벽 가운데가 통로 구멍이면 옆으로 옮겨 실제 벽 칸에 붙인다.
  const torches = [];
  const isWall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cells[y * W + x] === TILE.WALL;
  // 문 장식(아치·배너)과 겹치지 않게: 같은 줄에서 문 칸과 4칸 이내면 횃불을 달지 않는다
  const nearDoor = (x, y) => { for (let dx = -4; dx <= 4; dx++) if (x + dx >= 0 && x + dx < W && cells[y * W + x + dx] === TILE.DOOR) return true; return false; };
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x0 = colX[c], w = colW[c], y0 = rowY[r];
      const mid = x0 + Math.floor(w / 2);
      for (const [wallY, zFace, nz] of [[y0 - 1, y0 * CELL, 1], [y0 + rowH, (y0 + rowH) * CELL, -1]]) {
        for (let k = 0; k < w; k++) {
          const x = mid + (k % 2 ? -1 : 1) * Math.ceil(k / 2);
          if (x < x0 || x >= x0 + w || !isWall(x, wallY) || nearDoor(x, wallY)) continue;
          torches.push({ x: (x + 0.5) * CELL, z: zFace, nx: 0, nz });
          break;
        }
      }
    }
  }

  return new GameMap({
    id: 'dungeon',
    name: 'map.dungeon',
    w: W,
    h: H,
    cells,
    spawn: { x: (hall.x + 6.5) * CELL, z: (hall.y + 4.5) * CELL },
    doors,
    torches,
    roomCenters,
    rooms,
  });
}

// 맵 2 "대마왕의 궁전" (2026-11-27): 큰 원통 홀. 가운데 왕좌의 방(ㄱ자 벽 4개로 둘러쌈) + 바깥 둘레 + 기둥 고리.
// 바깥벽은 둥글다(bounds). 소품(왕좌·발판·통·상자·잉크병)은 맵 데이터라 방장·클라이언트가 같이 부딪힌다.
function buildPalace() {
  // 2026-12-02 사용자: 둥근 홀 양옆(서·동)에 작은 네모 방 + 서·동 탈출문은 그 방 바깥벽으로 (북문은 그대로).
  //  격자를 가로로 E 칸씩 넓힌다: 세로 39 × 가로 55, 둥근 홀 가운데 칸 = (CX, C)
  const N = 39, C = 19; // 세로 39칸, 가운데 칸 19
  const E = 8; // 양옆 네모 방 자리 (칸)
  const W = N + E * 2, CX = C + E;
  const R = 34; // 바깥벽 반지름 (m)
  const cx = (CX + 0.5) * CELL, cz = (C + 0.5) * CELL; // 월드 중심 (55, 39)
  const cells = new Uint8Array(W * N).fill(TILE.WALL);
  const set = (x, y, t) => (cells[y * W + x] = t);
  // 원 안 (칸이 조금이라도 원 안에 걸치면 바닥 — 실제 경계는 bounds 원이 막는다)
  for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) {
    if (Math.hypot((x + 0.5) * CELL - cx, (y + 0.5) * CELL - cz) < R + 1.41) set(x, y, TILE.FLOOR);
  }
  // 양옆 네모 방 (안쪽 7×7칸 = 14m): 서쪽 방 칸 x 2~8, 동쪽 방은 거울. 둥근 벽과는 3칸(6m) 통로로 잇는다.
  //  annexes: 이 상자 안은 둥근 벽(bounds) 대신 격자 벽이 막는다 (GameMap), 그림은 PalaceBuilder 가 네모 벽·바닥·천장으로.
  const annexes = [];
  for (const side of [-1, 1]) {
    const gx = (x) => (side < 0 ? x : W - 1 - x); // 서쪽 기준 칸 → 이쪽 칸
    for (let y = C - 3; y <= C + 3; y++) for (let x = 2; x <= 8; x++) set(gx(x), y, TILE.FLOOR);
    for (let y = C - 1; y <= C + 1; y++) set(gx(9), y, TILE.FLOOR); // 통로 (방 벽 뚫기)
    for (const y of [C - 2, C + 2]) set(gx(10), y, TILE.WALL); // 통로 옆벽 (둥근 벽 틈 가장자리)
    const box = (x0, x1, y0, y1) => ({ x0: Math.min(gx(x0), gx(x1)) * CELL, x1: (Math.max(gx(x0), gx(x1)) + 1) * CELL, z0: y0 * CELL, z1: (y1 + 1) * CELL });
    annexes.push({ side: side < 0 ? 'west' : 'east', room: box(2, 8, C - 3, C + 3), passage: box(9, 12, C - 1, C + 1) });
  }
  // 왕좌의 방: 네 모서리 ㄱ자 벽 (가운데에서 7칸, 팔 길이 5칸) → 동서남북에 10m 입구
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    for (let k = 3; k <= 7; k++) {
      set(CX + sx * k, C + sy * 7, TILE.WALL);
      set(CX + sx * 7, C + sy * k, TILE.WALL);
    }
  }
  // 기둥: 바깥 둘레 고리 8개 + 왕좌의 방 안 4개
  const pillar = (x, y) => set(x, y, TILE.PILLAR);
  for (let i = 0; i < 8; i++) {
    const a = ((22.5 + i * 45) * Math.PI) / 180;
    pillar(Math.round(CX + Math.sin(a) * 11.5), Math.round(C - Math.cos(a) * 11.5));
  }
  [[-4, -2], [4, -2], [-4, 3], [4, 3]].forEach(([dx, dy]) => pillar(CX + dx, C + dy));

  // 탈출 문 후보 3곳: 북(둥근 벽 바깥 2칸) · 서·동(네모 방 바깥벽)
  const doors = [];
  const door = (name, list, dir) => {
    list.forEach(([x, y]) => set(x, y, TILE.DOOR));
    const mx = list.reduce((s, c) => s + c[0], 0) / list.length;
    const my = list.reduce((s, c) => s + c[1], 0) / list.length;
    doors.push({ name, cells: list, center: { x: (mx + 0.5) * CELL, z: (my + 0.5) * CELL }, dir });
  };
  const span = (a, b, fn) => { const out = []; for (let i = a; i <= b; i++) out.push(...fn(i)); return out; };
  door('door.north', span(CX - 1, CX + 1, (x) => [[x, 0], [x, 1]]), { x: 0, z: -1 });
  door('door.west', span(C - 1, C + 1, (y) => [[0, y], [1, y]]), { x: -1, z: 0 });
  door('door.east', span(C - 1, C + 1, (y) => [[W - 1, y], [W - 2, y]]), { x: 1, z: 0 });

  // 바깥벽 위의 자리: 북쪽에서 시계방향 각도(도) → 벽 위 점 + 안쪽 방향
  const onWall = (deg, inset = 0) => {
    const a = (deg * Math.PI) / 180;
    return { x: cx + Math.sin(a) * (R - inset), z: cz - Math.cos(a) * (R - inset), nx: -Math.sin(a), nz: Math.cos(a), ry: -a };
  };
  // 횃불 (문 근처 제외)
  const torches = [45, 135, 165, 195, 225, 315].map((d) => { const w = onWall(d); return { x: w.x, z: w.z, nx: w.nx, nz: w.nz }; });

  // 소품. solid = 부딪힘 모양 (r 원 / hx·hz 상자), h = 윗면 높이(m, 점프로 닿으면 올라설 수 있음), tall = 총알·시야도 막음
  const props = [];
  const add = (p) => props.push(p);
  // 스테인드글라스 창 (벽에 붙음, 높이는 VIEW_H 안)
  for (const d of [30, 60, 120, 150, 180, 210, 240, 300, 330]) { const w = onWall(d, 0.12); add({ kind: 'window', x: w.x, z: w.z, ry: w.ry }); }
  // 벽에 반쯤 박힌 기둥 (2026-12-03 사용자 궁전 아트 B안): 창마다 양옆에 하나씩 — 창을 기둥이 감싼 모양. 그림은 render/PalaceRing.js
  //  중심을 벽 바로 뒤(벽 밖 PILASTER.back m)에 두어 반쯤만 홀로 나온다. 부딪힘·시야도 막음(키 큰 돌기둥)
  const PILASTER = { side: 3.3, back: 0.15, r: 0.6 }; // 창 가운데에서 벽 따라 떨어진 거리(m) · 벽 뒤로 들어간 거리 · 부딪힘 반지름
  for (const d of [30, 60, 120, 150, 180, 210, 240, 300, 330]) for (const k of [-1, 1]) {
    const w = onWall(d + ((k * PILASTER.side) / R) * (180 / Math.PI), -PILASTER.back);
    add({ kind: 'pilaster', x: w.x, z: w.z, ry: w.ry, solid: { r: PILASTER.r }, tall: true });
  }
  // 왕좌의 방: 왕좌(북쪽을 봄) + 앞 계단 + 붉은 카펫 + 잉크병
  // 2026-11-30: 발판(pad) → 왕좌 계단(stairs, 장식 — 한 층 맵이라 오르지 못함), 카펫은 가운데 마법진(sigil) 앞뒤로 나눔
  const throneZ = cz + 10;
  add({ kind: 'throne', x: cx, z: throneZ, ry: Math.PI }); // 그림만 — 부딪힘은 아래 thronepart 셋
  // 2026-12-02 사용자: 의자에 점프해서 올라가게 — 통짜 3.4m 상자 → 모델을 잰 세 덩어리 (왕좌는 북쪽을 봄 = 앞이 z 작은 쪽)
  //  발받침(앞, 높이 0.53) · 앉는 자리(높이 1.12 — 계단 위 단 1.43 에서 내려앉거나 바닥에서 발받침 거쳐 점프) · 등받이(뒤, 3.4, 못 오름)
  add({ kind: 'thronepart', x: cx, z: throneZ - 0.75, ry: Math.PI, solid: { hx: 1.1, hz: 0.35 }, h: 0.53 });
  add({ kind: 'thronepart', x: cx, z: throneZ - 0.05, ry: Math.PI, solid: { hx: 1.35, hz: 0.35 }, h: 1.12, tall: true });
  add({ kind: 'thronepart', x: cx, z: throneZ + 0.7, ry: Math.PI, solid: { hx: 1.35, hz: 0.4 }, h: 3.4, tall: true });
  // 2026-11-30 사용자: 계단은 실제로 밟고 올라갈 수 있어야 → 경사(ramp): 앞(북쪽) 0 → 왕좌 쪽 h. 옆·뒤는 막힘
  // 2026-12-01 TRELLIS 계단(2.9 × 4.2): 앞 2.7m 가 계단(0.28 → 1.43m), 왕좌 쪽 1.5m 는 높이 1.43 평평한 단 (모델을 잘라 잰 값).
  //  그림(stairs)은 부딪힘 없이, 판정은 그림 없는 'stairpart' 둘 — 경사 + 위에서 걸어 들어가는 단
  add({ kind: 'stairs', x: cx, z: throneZ - 3.1, ry: Math.PI });
  // 2026-12-02 사용자: 양옆 손잡이에 안 걸림 → 걷는 폭은 손잡이 안쪽(±1.09)만, 손잡이(폭 0.37, 높이 0.85→2.1)는 못 넘는 벽으로 (모델을 잰 값)
  add({ kind: 'stairpart', x: cx, z: throneZ - 3.85, ry: Math.PI, solid: { hx: 1.08, hz: 1.35 }, h: 1.43, ramp: true });
  for (const sx of [-1, 1]) add({ kind: 'stairrail', x: cx + sx * 1.275, z: throneZ - 3.1, ry: Math.PI, solid: { hx: 0.19, hz: 2.1 } });
  //  단은 경사 끝보다 0.3m 뒤에서 시작 — 몸(반지름 0.45)이 단에 닿을 때 발이 이미 윗면 근처라 막히지 않게 (사이 0.3m 는 경사 끝 높이로 선다)
  add({ kind: 'stairpart', x: cx, z: throneZ - 1.6, ry: Math.PI, solid: { hx: 1.08, hz: 0.6 }, h: 1.43 });
  const sigilZ = cz - 3; // 시작 지점 바로 북쪽, 가운데 샹들리에 아래
  add({ kind: 'sigil', x: cx, z: sigilZ, ry: 0, y: -0.42 }); // 바닥 판(두께 0.58)을 묻어 테두리만 살짝 — 밟고 지나감
  add({ kind: 'carpet', x: cx, z: (cz - 14 + sigilZ - 3.1) / 2, ry: 0, len: sigilZ - 3.1 - (cz - 14), w: 2.4 });
  add({ kind: 'carpet', x: cx, z: (sigilZ + 3.1 + throneZ - 5.2) / 2, ry: 0, len: throneZ - 5.2 - (sigilZ + 3.1), w: 2.4 });
  // (왕좌 곁 장식 잉크병 6개는 2026-11-30 사용자 지시로 뺌 — 잉크병은 새 "잉크병" 놀이 요소로만 쓴다)
  // 왕좌 곁: 촛대 · 뒤 깃발 (대칭) + 왕좌의 방 북쪽 입구 양옆 깃발 (2026-11-30)
  for (const sx of [-1, 1]) {
    add({ kind: 'candelabra', x: cx + sx * 3.3, z: throneZ - 0.2, ry: 0, solid: SOLID.candelabra });
    add({ kind: 'standard', x: cx + sx * 2.6, z: throneZ + 1.4, ry: Math.PI, solid: SOLID.standard });
    add({ kind: 'standard', x: cx + sx * 4.3, z: cz - 16, ry: Math.PI, solid: SOLID.standard });
  }
  // 보물 더미는 한쪽에만 (사용자 2026-11-30: 대칭이 필요 없는 건 흩어 놓기)
  add({ kind: 'treasure', x: cx - 5.3, z: throneZ + 1.9, ry: 0.5, solid: SOLID.treasure, h: 0.78 });
  // 샹들리에 (천장에 매달림 — 높이는 VIEW_H 까지만)
  add({ kind: 'chandelier', x: cx, z: cz - 3 });
  for (const d of [0, 90, 180, 270]) { const w = onWall(d, 10); add({ kind: 'chandelier', x: w.x, z: w.z }); }
  // 바깥 둘레: 벽에 붙은 통·상자·잉크병 무더기 (문·창 앞 피함)
  const pile = (deg, list) => {
    const a = (deg * Math.PI) / 180;
    const tx = Math.cos(a), tz = Math.sin(a); // 벽을 따라가는 방향
    for (const [kind, along, inset] of list) {
      const w = onWall(deg, inset);
      const x = w.x + tx * along, z = w.z + tz * along;
      if (kind === 'barrel') add({ kind, x, z, ry: along * 1.3, solid: SOLID.barrel, h: 1.1 });
      else if (kind === 'crate') add({ kind, x, z, ry: w.ry + along * 0.2, solid: SOLID.crate, h: 1.05 });
      else add({ kind, x, z, ry: along, solid: { r: 0.3 }, h: 0.6 });
    }
  };
  pile(45, [['barrel', -1.6, 1.3], ['barrel', -0.5, 1.2], ['crate', 1.0, 1.3]]);
  pile(105, [['crate', -0.6, 1.3], ['barrel', 1.6, 1.2]]); // 장식 잉크병은 뺌 (2026-11-30 사용자)
  pile(160, [['barrel', -1.2, 1.2], ['crate', 0.2, 1.3], ['crate', 0.4, 2.5]]);
  pile(225, [['crate', -1.0, 1.3], ['barrel', 0.4, 1.2]]);
  pile(285, [['barrel', -0.8, 1.2], ['barrel', 0.4, 1.3]]);
  pile(330, [['crate', -1.4, 1.3], ['barrel', -0.1, 1.2]]);
  // 둘레 가운데쯤 엄폐용 상자 더미
  for (const d of [70, 200, 250, 20]) {
    const w = onWall(d, 7.5);
    add({ kind: 'crate', x: w.x, z: w.z, ry: w.ry, solid: SOLID.crate, h: 1.05 });
    add({ kind: 'barrel', x: w.x + w.nz * 1.1, z: w.z - w.nx * 1.1, ry: d, solid: SOLID.barrel, h: 1.1 });
  }

  // 이야기 소품 (2026-11-30, 사용자 ComfyUI 모델).
  //  대칭: 왕좌의 방 네 입구 앞 문지기 석상(바깥을 봄, 엄폐물).
  //  흩어 놓기(사용자: 대칭 필요 없는 건 무작위로): 바깥벽 갑옷(엄폐물)·촛대·보물, 바닥 깨진 조각(밟고 지나감).
  //  무작위는 고정 씨앗 — 방장·모든 플레이어가 같은 맵을 만든다 (Math.random 쓰면 안 됨). 문·통·상자 무더기·서로를 피한다.
  for (const d of [0, 90, 180, 270]) {
    const w = onWall(d, R - 19.5);
    add({ kind: 'statue', x: w.x, z: w.z, ry: w.ry + Math.PI, solid: SOLID.statue, tall: true });
  }
  let seed = 20261130;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const doorAngles = [0, 90, 270]; // 문 앞은 넓게 비운다 (탈출로)
  const busyAngles = [45, 105, 160, 225, 285, 330, 20, 70, 200, 250]; // 통·상자 무더기 (벽가·둘레 가운데) + 놓은 소품
  const off = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const angleFree = (d, gap) => doorAngles.every((b) => off(d, b) > 16) && busyAngles.every((b) => off(d, b) > gap);
  const scatter = (kind, count, { inset, gap, solid, extra = {}, face = true }) => {
    for (let n = 0, tries = 0; n < count && tries < 200; tries++) {
      const d = rnd() * 360;
      if (!angleFree(d, gap)) continue;
      const w = onWall(d, inset[0] + rnd() * (inset[1] - inset[0]));
      if (props.some((p) => Math.hypot(p.x - w.x, p.z - w.z) < 3.5)) continue;
      add({ kind, x: w.x, z: w.z, ry: face ? w.ry + (rnd() - 0.5) * 0.7 : rnd() * Math.PI * 2, ...(solid ? { solid } : {}), ...extra });
      busyAngles.push(d);
      n++;
    }
  };
  // 갑옷 2026-12-01 새 모델: 받침대 0.95 × 0.95, 어깨 폭 1.15 → 부딪힘 폭을 어깨에 맞춤
  scatter('armor', 3, { inset: [1.1, 1.4], gap: 9, solid: SOLID.armor, extra: { tall: true } });
  scatter('candelabra', 4, { inset: [0.9, 2.2], gap: 7, solid: SOLID.candelabra });
  scatter('treasure', 1, { inset: [1.4, 2.0], gap: 8, solid: SOLID.treasure, extra: { h: 0.78 } });
  scatter('tiles', 4, { inset: [6, 18], gap: 4, extra: { y: -0.03 }, face: false });

  // 양옆 네모 방 소품 (2026-12-02 사용자: 오브젝트로 채우기). u = 바깥벽(탈출문)에서 안쪽으로 m (0~14), v = 가운데에서 남북 m (±7 이 벽).
  //  서쪽 = 무기고(갑옷·상자), 동쪽 = 보물 창고(보물·촛대 — 악마 석상은 12-03 사용자 지시로 뺌). 둘 다 샹들리에·문 옆 깃발·카펫(문 → 통로), 가운데 낮은 엄폐물.
  const BAR = { solid: SOLID.barrel, h: 1.1 }, CRATE = { solid: SOLID.crate, h: 1.05 };
  for (const a of annexes) {
    const west = a.side === 'west';
    const ox = west ? a.room.x0 : a.room.x1, sx = west ? 1 : -1;
    const put = (kind, u, v, ry = 0, extra = {}) => add({ kind, x: ox + sx * u, z: cz + v, ry: west ? ry : -ry, ...extra });
    put('carpet', 7.5, 0, Math.PI / 2, { len: 15, w: 2.4 });
    put('chandelier', 7, 0);
    // (창 2개는 2026-12-03 사용자 지시로 뺌)
    // 탈출문 문틀(GLB)이 바깥벽에서 방 쪽 1.73m · 가운데 ±6m 를 차지한다(EscapeGate.gateFootprint) → 깃발·촛대는 그 앞에 (12-03 사용자: 촛대가 문틀에 파묻힘)
    for (const v of [-4.6, 4.6]) put('standard', 2.3, v, Math.PI / 2, { solid: SOLID.standard });
    for (const v of [-5.9, 5.9]) put('candelabra', 2.5, v, 0, { solid: SOLID.candelabra });
    if (west) {
      put('armor', 4, -6.3, 0, { solid: SOLID.armor, tall: true });
      put('armor', 10, -6.3, 0, { solid: SOLID.armor, tall: true });
      put('armor', 7, 6.3, Math.PI, { solid: SOLID.armor, tall: true });
      put('crate', 12.8, 5.8, 0.2, CRATE);
      put('crate', 11.6, 6.0, -0.1, CRATE);
      put('barrel', 12.9, 4.6, 0, BAR);
      put('crate', 12.8, -5.8, 0.3, CRATE);
      put('crate', 5, 3, 0.4, CRATE); // 엄폐물
      put('barrel', 9.5, -3, 0, BAR);
    } else {
      put('treasure', 4.6, -5.6, 0.4, { solid: SOLID.treasure, h: 0.78 });
      put('treasure', 11.5, 5.4, -0.6, { solid: SOLID.treasure, h: 0.78 });
      put('candelabra', 6.5, -6.2, 0, { solid: SOLID.candelabra });
      put('candelabra', 8.5, 6.2, 0, { solid: SOLID.candelabra });
      put('crate', 4.4, 5.7, 0.3, CRATE);
      put('barrel', 5.6, 6.0, 0, BAR);
      put('crate', 9, -3, -0.3, CRATE); // 엄폐물
      put('barrel', 5, 3, 0, BAR);
    }
  }

  // 방(사각형): 왕좌의 방 먼저 (roomAt 은 처음 맞는 방), 그다음 네 사분면 (원 밖 점은 isFloor 가 걸러냄)
  const hall = { x0: (CX - 6) * CELL, z0: (C - 6) * CELL, x1: (CX + 7) * CELL, z1: (C + 7) * CELL };
  const quad = (sx, sz) => ({ x0: sx < 0 ? cx - R : cx, x1: sx < 0 ? cx : cx + R, z0: sz < 0 ? cz - R : cz, z1: sz < 0 ? cz : cz + R });
  const rooms = [hall, quad(-1, -1), quad(1, -1), quad(-1, 1), quad(1, 1), ...annexes.map((a) => a.room)];
  const roomCenters = [{ x: cx, z: cz }, ...[315, 45, 225, 135].map((d) => onWall(d, 8)), ...annexes.map((a) => ({ x: (a.room.x0 + a.room.x1) / 2, z: cz }))].map(({ x, z }) => ({ x, z }));

  return new GameMap({
    id: 'palace',
    name: 'map.palace',
    w: W,
    h: N,
    cells,
    spawn: { x: cx, z: cz },
    doors,
    torches,
    roomCenters,
    rooms,
    bounds: { x: cx, z: cz, r: R },
    annexes,
    props,
    // 기둥 칸(2m)의 총알 모양 = 기둥 모델(arch_pillar_ornate, 칸 0.95 폭·천장까지 맞춤)을 높이별로 잰 반지름.
    //  격자 칸 가장자리에서 총알이 멈춰 기둥 옆 공중에 자국이 떴다 (2026-12-03 사용자 사진). 기둥 모델을 바꾸면 다시 잰다
    pillarShot: [{ h: 1.0, r: 0.7 }, { h: 5.0, r: 0.49 }, { h: 5.5, r: 0.67 }, { h: 6.0, r: 0.58 }, { h: 6.5, r: 0.47 }, { h: 99, r: 0.15 }],
  });
}

// 맵 3 "어둠의 미로 성채" (2026-11-29, 사용자 사진 IMG_1324): 지하 성채·감옥 미로.
// 중앙 교차 홀 + 큰 방·작은 방 10개 + 좁은 복도·우회로 + 막다른 방 2개(서 E·동 G).
// 복도 폭 = 4칸(8m) 주회랑 / 3칸(6m) 통로. 보스 최대 충돌 반지름 1.6m(지름 3.2m)라 3칸(6m)에서도
// 1.4m 씩 여유가 남는다 (src/shared/judge/StatCalculator.js 의 radius clamp(…, 1.6) 확인).
// 좌표는 57×57 격자. 방·복도는 사각형을 파서 만들고, 겹치는 곳이 자연스러운 출입구가 된다.
function buildMaze() {
  const W = 57, H = 57;
  const cells = new Uint8Array(W * H).fill(TILE.WALL);
  const rect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * W + x] = TILE.FLOOR;
  };

  // 방 (월드 좌표는 칸 × CELL). hall = 중앙 교차 홀, 나머지 10개.
  const roomDefs = [
    ['hall', 23, 23, 33, 33], // 중앙 교차 홀 (동서남북 4갈래)
    ['A', 5, 6, 15, 16],      // 북서 감옥 (큰 방)
    ['B', 24, 4, 31, 13],     // 북쪽 현관 (북 탈출문)
    ['C', 39, 6, 51, 15],     // 북동 성채 홀
    ['D', 4, 28, 11, 36],     // 서쪽 창고 (서 탈출문)
    ['E', 4, 18, 9, 24],      // 서쪽 막다른 방
    ['F', 44, 32, 52, 40],    // 동쪽 방 (동 탈출문)
    ['G', 45, 17, 50, 22],    // 동쪽 막다른 방
    ['H', 5, 42, 14, 51],     // 남서 방
    ['I', 24, 42, 34, 51],    // 남쪽 큰 방
    ['J', 43, 43, 51, 51],    // 남동 방
  ];
  // 복도 — 4칸(8m) 주회랑·연결로, 좁은 통로도 3칸 이상
  const corrDefs = [
    [26, 16, 29, 23],   // 홀 북쪽 팔
    [26, 33, 29, 42],   // 홀 남쪽 팔
    [13, 26, 23, 29],   // 홀 서쪽 팔
    [33, 26, 41, 29],   // 홀 동쪽 팔
    [27, 2, 31, 4],     // 북문 진입로
    [26, 13, 29, 18],   // B → 북 팔
    [12, 15, 29, 18],   // 북쪽 회랑 (A 와 이어짐)
    [13, 15, 16, 26],   // 서쪽 회랑 (북 회랑 → 서 팔)
    [38, 14, 41, 43],   // 동쪽 회랑 (C → 남쪽)
    [39, 18, 47, 21],   // G 막다른 방 통로
    [38, 33, 46, 36],   // F 와 동쪽 회랑
    [52, 34, 54, 37],   // 동문 진입로
    [2, 31, 5, 34],     // 서문 진입로
    [11, 26, 16, 30],   // D ↔ 서 팔
    [9, 19, 14, 22],    // E 막다른 방 통로
    [14, 38, 29, 41],   // 남쪽 회랑 (서쪽 절반)
    [11, 38, 14, 42],   // 남서 회랑
    [38, 40, 46, 43],   // J 와 동쪽 회랑
    [14, 45, 26, 48],   // H ↔ I 남쪽 연결
  ];
  const rooms = roomDefs.map(([, x0, y0, x1, y1]) => ({ x0: x0 * CELL, z0: y0 * CELL, x1: (x1 + 1) * CELL, z1: (y1 + 1) * CELL }));
  roomDefs.forEach(([, x0, y0, x1, y1]) => rect(x0, y0, x1, y1));
  corrDefs.forEach(([x0, y0, x1, y1]) => rect(x0, y0, x1, y1));

  // 기둥 → 2026-11-30 사용자: "미로는 기둥 빼고 그 자리에 어울리는 오브젝트" — 기둥 칸은 바닥으로 두고,
  // 아래 "이야기 소품" 에서 같은 자리(pillarSpots)에 돌무더기·관·묘비·해골·깃발을 놓는다 (엄폐물 역할 이어받음).
  // (예전 기둥: 큰 방 안쪽, 출입구에서 2칸 이상 — 보스가 지나갈 폭)
  const pillarSpots = [
    [25, 25, 'rockpile'], [31, 25, 'coffin'], [25, 31, 'skulls'], [31, 31, 'tombstone'], // 홀 네 모서리 — 12-03 아래 'inHall' 에서 빠짐(난수 순서 지키려고 줄은 남김)
    [7, 8, 'rockpile'], [13, 8, 'coffin'], [7, 13, 'boneflag'],                         // A
    [26, 6, 'rockpile'], [29, 10, 'skulls'],                                            // B
    [43, 8, 'tombstone'], [49, 8, 'rockpile'], [43, 13, 'skulls'], [49, 13, 'boneflag'], // C
    [9, 35.4, 'coffin', 0], [10, 34, 'tombstone'],                                      // D (관은 남쪽 벽을 따라 눕힘 — 12-01 동쪽 입구 앞에서 옮김)
    [48.25, 32.75, 'rockpile'], [50, 38, 'coffin'],                                     // F (돌무더기는 북쪽 벽 가운데 — 12-01 서쪽 입구 앞에서 옮김)
    [7, 44, 'skulls'], [12, 49, 'tombstone'],                                           // H
    [26, 44, 'boneflag'], [32, 49, 'rockpile'],                                         // I
    [49, 49, 'coffin'],                                                                 // J
  ];

  // 탈출문 3곳 (북·서·동 바깥벽). 문은 3칸(6m) 폭 — 보스 지름 3.2m 가 넉넉히 지난다
  const doors = [];
  const door = (name, list, dir) => {
    list.forEach(([x, y]) => (cells[y * W + x] = TILE.DOOR));
    const mx = list.reduce((s, c) => s + c[0], 0) / list.length;
    const my = list.reduce((s, c) => s + c[1], 0) / list.length;
    doors.push({ name, cells: list, center: { x: (mx + 0.5) * CELL, z: (my + 0.5) * CELL }, dir });
  };
  const span = (a, b, fn) => { const out = []; for (let i = a; i <= b; i++) out.push(...fn(i)); return out; };
  door('door.north', span(28, 30, (x) => [[x, 0], [x, 1]]), { x: 0, z: -1 });
  door('door.west', span(32, 34, (y) => [[0, y], [1, y]]), { x: -1, z: 0 });
  door('door.east', span(35, 37, (y) => [[W - 1, y], [W - 2, y]]), { x: 1, z: 0 });
  // 2026-12-02 사용자: 문틀(12m)이 문 앞 통로(6m)보다 넓어 옆벽에 파묻힘 → 통로를 양옆 한 칸씩 끝까지 넓힌다(10m, 보이는 것 = 부딪힘)
  for (const d of doors) widenApproach(cells, W, H, d, 1);

  // 레버 문 2개 (2026-12-03 사용자): 중앙 홀 북쪽 팔·서쪽 팔 — 둘 다 돌아가는 길이 있는 곳 (동쪽 팔은 막으면 동쪽 구역이 끊김).
  //  문 = 통로를 가로지르는 한 줄(4칸 8m), 레버 = 문 양쪽 2칸 앞 옆벽에 하나씩 (어느 쪽에 갇혀도 열 수 있게)
  const gates = [
    gateRow({ along: 'x', a: 26, b: 29, at: 20, levers: [[30, 18, -1, 0], [30, 22, -1, 0]] }), // 북쪽 팔: x 26~29 · y 20, 레버는 동쪽 벽(x 30)
    gateRow({ along: 'z', a: 26, b: 29, at: 19, levers: [[17, 25, 0, 1], [21, 25, 0, 1]] }),  // 서쪽 팔: y 26~29 · x 19, 레버는 북쪽 벽(y 25)
  ];

  // 횃불: 방·복도 벽면에 고르게 (문 장식과 7m 이내는 건너뜀). 후보를 섞어서 9m 이상 띄워 최대 60개.
  const torches = [];
  const nearDoor = (x, y) => doors.some((d) => Math.hypot((x + 0.5) * CELL - d.center.x, (y + 0.5) * CELL - d.center.z) < 7);
  const cand = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (cells[y * W + x] !== TILE.WALL || nearDoor(x, y)) continue;
      // [이웃 dx, dy, 면 위치 보정, 법선]
      for (const [dx, dy, ox, oz, nx, nz] of [[-1, 0, -0.5, 0, -1, 0], [1, 0, 0.5, 0, 1, 0], [0, -1, 0, -0.5, 0, -1], [0, 1, 0, 0.5, 0, 1]]) {
        if (cells[(y + dy) * W + (x + dx)] !== TILE.FLOOR) continue;
        cand.push({ x: (x + 0.5) * CELL + ox * CELL, z: (y + 0.5) * CELL + oz * CELL, nx, nz, k: ((x * 73856093) ^ (y * 19349663) ^ ((nx + 2) * 83492791) ^ ((nz + 2) * 2654435761)) >>> 0 });
      }
    }
  }
  cand.sort((a, b) => a.k - b.k);
  for (const c of cand) {
    if (torches.length >= 60) break;
    if (torches.some((t) => Math.hypot(t.x - c.x, t.z - c.z) < 9)) continue;
    torches.push({ x: c.x, z: c.z, nx: c.nx, nz: c.nz });
  }
  // 불 켜진 횃불 (2026-12-02 사용자 "미로에 벽 횃불, 무작위로 띄엄띄엄"): 섞인 순서대로 서로 LIT_GAP m 이상 떨어진 것만, 최대 LIT_MAX 개.
  // 나머지 자리는 그대로 두어(불 꺼진 자리) 다른 벽 장식 배치가 바뀌지 않게 한다. 그리는 쪽은 테마 torches: 'lit'
  const LIT_GAP = 17, LIT_MAX = 20;
  const lit = [];
  for (const t of torches) {
    if (lit.length >= LIT_MAX || lit.some((o) => Math.hypot(o.x - t.x, o.z - t.z) < LIT_GAP)) continue;
    t.lit = true;
    lit.push(t);
  }

  // 소품 (충돌 있음): 방 벽 쪽 통·상자. 작은 막다른 방(E·G)에는 두지 않는다 (보스가 못 지나감)
  // (장식 잉크병 5개는 2026-11-30 사용자 지시로 뺌 — 잉크병은 새 "잉크병" 놀이 요소로만 쓴다)
  const props = [];
  const prop = (kind, cx, cy, ry, solid, h) => props.push({ kind, x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL, ry, solid, h });
  const barrel = (cx, cy) => prop('barrel', cx, cy, (cx * 7 + cy * 3) * 0.4, SOLID.barrel, 1.1);
  const crate = (cx, cy) => prop('crate', cx, cy, (cx + cy) * 0.2, SOLID.crate, 1.05);
  [[6, 7], [44, 7], [46, 7], [5, 29], [45, 33], [51, 33], [6, 43], [25, 43], [44, 50]].forEach(([x, y]) => barrel(x, y));
  // (상자 4개는 2026-12-01 미로 소품이 커지며 겹쳐서 옆 칸으로: 14,9→15,11 · 25,5→24,8 · 10,35→7,36 · 51,39→47,40)
  [[15, 11], [10, 7], [24, 8], [50, 9], [7, 36], [47, 40], [13, 50], [33, 50], [50, 44]].forEach(([x, y]) => crate(x, y));

  // 이야기 소품 (2026-11-30, 사용자 ComfyUI 모델 — 귀여운 으스스함). 방마다 주제: A 감옥(철창·사슬), E 막다른 방(해골·뼈·초),
  // G 막다른 방(작은 묘지), C·I 큰 방(관·묘비), 갈림길(표지판), 북 탈출문 안쪽 깃발(문 양옆이라 대칭).
  // 사용자: 대칭이 필요 없는 건 흩어 놓기 → 칸 안에서 조금씩 어긋나게·돌려 놓는다 (고정 씨앗: 모두 같은 맵).
  // 칸 좌표(소수 가능). 막다른 방·좁은 통로에는 보스(지름 3.2m)가 지나갈 폭을 남기고 벽가에 둔다.
  let seed = 571129;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const deco = (kind, cx, cy, extra = {}) => props.push({
    kind, x: (cx + 0.5 + (rnd() - 0.5) * 0.5) * CELL, z: (cy + 0.5 + (rnd() - 0.5) * 0.5) * CELL, ry: rnd() * Math.PI * 2, ...extra,
  });
  const facing = (ry) => ({ ry: ry + (rnd() - 0.5) * 0.5 }); // 앞을 봐야 하는 것(관·묘비·표지판)은 대충 그 방향
  // 크기·부딪힘 (2026-12-01 사용자: "미로가 허전 — 같은 걸 여러 번 반복하지 말고 크기만 2배 정도, 초는 작아도 되고 뼈는 작다, 비율은 너가")
  //  모델 크기는 config/models.js maze_* (가장 긴 변 m). 여기 값은 그 크기에서 잰 바닥 모양:
  //  해골 2.6×2.6 높이 1.6 · 뼈 4×3.9 납작(0.5, 밟고 지나감) · 관 3.4(로컬 X 가 긴 쪽)×1.9 높이 1.9 · 철창 높이 3.6(매달림)
  //  표지판 높이 3.8 · 사슬 2.4×2.2 높이 0.9(점프로 올라섬) · 묘비 1.9(X)×1.2 높이 2.4 · 초 1.4 · 돌무더기 4×3.5 높이 2.3 · 깃발 높이 5
  const MZ = {
    skulls: { solid: SOLID.skulls },
    chainpile: { solid: SOLID.chainpile, h: 0.94 },
    tombstone: { solid: SOLID.tombstone },
    coffin: { solid: SOLID.coffin },
    rockpile: { solid: SOLID.rockpile },
    signpost: { solid: SOLID.signpost },
    boneflag: { solid: SOLID.boneflag },
    cage: { hang: 3.6 },
  };
  const put = (kind, cx, cy, ry) => deco(kind, cx, cy, { ...(ry === undefined ? {} : facing(ry)), ...(MZ[kind] || {}) });
  // 랜드마크 (2026-12-03 사용자 "미로맵에 엄청 큰 부서진 석상"): 중앙 홀 가운데 목 부러진 기사 석상(높이 10m, 받침 약 5.6×4.8m — 시야·총알 막음)
  //  + 북동쪽 바닥에 떨어진 머리(3m, 큰 몸 길을 막지 않는 자리 — 서쪽 팔 입구는 막혀서 옮김). 석상이 홀 가운데라 시작 자리(spawn)는 그 남쪽으로 옮김
  props.push({ kind: 'bigstatue', x: 28.5 * CELL, z: 27.75 * CELL, ry: 0, solid: SOLID.bigstatue, tall: true });
  props.push({ kind: 'statuehead', x: 60.3, z: 49.6, y: -0.35, ry: 0.9, tilt: { x: 0, z: 1.25, h: 1.3 }, solid: SOLID.statuehead, tall: true }); // 옆으로 쓰러져 볼이 바닥에 (12-03 사용자 A안 — PalaceBuilder p.tilt)
  // A 북서 감옥: 매달린 철창 2 (부딪힘 없음 — 머리 위) · 사슬 무더기 · 해골 · 뼈
  put('cage', 10, 11);
  put('cage', 12.5, 14);
  put('chainpile', 14.6, 15.4);
  put('skulls', 5.3, 11.5);
  put('bones', 9, 14.5);
  // E 서쪽 막다른 방: 해골 무더기 · 뼈 · 초
  put('skulls', 4.6, 18.8);
  put('bones', 7, 22.5);
  put('candles', 5.4, 20.6);
  // G 동쪽 막다른 방: 작은 묘지 (묘비 2 · 초 · 뼈)
  put('tombstone', 46, 17.4, 0);
  put('tombstone', 49.4, 17.6, 0);
  put('candles', 47.7, 18.2);
  put('bones', 48, 21.4);
  // C 북동 성채 홀: 관 2 (엄폐물) · 묘비 · 초
  put('coffin', 40, 10.5, 0);
  put('coffin', 50.5, 12.5, 0);
  put('tombstone', 41, 14.6, Math.PI);
  put('candles', 41.2, 9);
  // I 남쪽 큰 방: 관 (벽가) · 해골 · 뼈 · 초
  put('coffin', 29, 50.6, 0); // 남쪽 벽에 나란히 (커져서 세로로는 벽에 걸림)
  put('skulls', 33.7, 44.5);
  put('bones', 30.5, 46.5);
  put('candles', 27, 49.5);
  // H 남서 방: 철창 · 사슬 · 돌무더기
  put('cage', 9.5, 47);
  put('chainpile', 13.4, 42.6);
  put('rockpile', 5.8, 47.5);
  // D 서쪽 창고 · J 남동 방: 돌무더기 · 묘비 · 뼈
  put('rockpile', 5.3, 35.2); // 2026-12-01: 동쪽 입구(3칸) 바로 앞이라 큰 몬스터가 못 들어왔다 → 남서 구석
  put('rockpile', 47.5, 45.5);
  put('tombstone', 50.7, 47.5, -Math.PI / 2);
  put('bones', 45, 48);
  // 갈림길 표지판 (중앙 홀 모서리 · B 현관 · F 동쪽 방) — 길 찾기 도움
  put('signpost', 24.2, 32.6, Math.PI / 4);
  put('signpost', 30.6, 12.4, Math.PI);
  put('signpost', 44.6, 38.6, Math.PI / 2);
  // 예전 기둥 자리 (엄폐물 — 기둥을 뺀 대신, 2026-11-30)
  // 4번째 값 = 고정 방향(대충 아니라 정확히 — 벽에 붙여 눕힐 때). 난수 쓰는 횟수는 같게 둔다 (뒤 소품 자리가 그대로이도록)
  for (const [cx, cy, kind, ry] of pillarSpots) {
    put(kind, cx, cy);
    if (ry !== undefined) props[props.length - 1].ry = ry;
  }
  // 북 탈출문 안쪽 양옆 깃발 (대칭)
  props.push({ kind: 'boneflag', x: 27.6 * CELL, z: 4.6 * CELL, ry: 0, ...MZ.boneflag });
  props.push({ kind: 'boneflag', x: 31.3 * CELL, z: 4.6 * CELL, ry: 0, ...MZ.boneflag });

  // 중앙 홀은 석상·머리만 (2026-12-03 사용자 "석상과 석상 머리 제외하고 오브젝트 없애줘"): 홀 네 모서리 소품·표지판을 뺀다.
  //  위에서 놓을 때 빼지 않고 여기서 거르는 건, 난수 쓰는 횟수가 같아야 다른 방 소품 자리가 그대로이기 때문
  const [, hx0, hy0, hx1, hy1] = roomDefs.find(([n]) => n === 'hall');
  const HALL_KEEP = new Set(['bigstatue', 'statuehead']);
  const inHall = (p) => p.x >= hx0 * CELL && p.x <= (hx1 + 1) * CELL && p.z >= hy0 * CELL && p.z <= (hy1 + 1) * CELL;
  for (let i = props.length - 1; i >= 0; i--) if (inHall(props[i]) && !HALL_KEEP.has(props[i].kind)) props.splice(i, 1);
  const roomCenters = roomDefs.map(([, x0, y0, x1, y1]) => ({ x: ((x0 + x1 + 1) / 2) * CELL, z: ((y0 + y1 + 1) / 2) * CELL }));

  return new GameMap({
    id: 'maze',
    name: 'map.maze',
    w: W,
    h: H,
    cells,
    spawn: { x: 28.5 * CELL, z: 31.75 * CELL }, // 중앙 교차 홀 남쪽 (가운데는 석상 — 12-03)
    doors,
    torches,
    roomCenters,
    rooms,
    props,
    gates,
  });
}

// 맵 3 "햇살 미술실" (2026-11-30, 사용자: 귀염뽀짝·낮 햇살·밝게). 임시 맵 — 사용자가 소품·2D 를 바꿔 끼운다.
// 학교 미술동: 가운데 전시실(큰 케이크 조형물) + 미술실 2 · 조소실 · 현관 · 서/동 방 · 막다른 창고 2.
// 미로와 같은 규칙: 49×49 격자, 사각형을 파서 방·복도, 복도는 3칸(6m) 이상(보스 지름 3.2m), 탈출문 북·서·동.
// 소품은 맵 데이터(방장·클라이언트 같은 충돌). 흩어 놓는 건 고정 씨앗 (Math.random 금지 — 모두 같은 맵).
function buildArtRoom() {
  const W = 49, H = 49;
  const cells = new Uint8Array(W * H).fill(TILE.WALL);
  const rect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * W + x] = TILE.FLOOR;
  };
  const roomDefs = [
    ['hall', 18, 18, 30, 30], // 가운데 전시실 (케이크 조형물, 동서남북 4갈래)
    ['A', 3, 3, 14, 13],      // 북서 미술실 1 (책상 줄)
    ['B', 21, 3, 27, 10],     // 북쪽 현관 (북 탈출문)
    ['C', 34, 3, 45, 13],     // 북동 미술실 2 (큰 탁자)
    ['D', 3, 20, 11, 28],     // 서쪽 그림 교실 (서 탈출문, 이젤 반원)
    ['E', 3, 33, 8, 38],      // 서남 막다른 방 — 캔버스 창고
    ['F', 37, 20, 45, 28],    // 동쪽 방 (동 탈출문)
    ['G', 40, 34, 45, 39],    // 동남 막다른 방 — 재료 창고
    ['H', 17, 36, 31, 45],    // 남쪽 조소실 (흉상)
  ];
  const corrDefs = [
    [23, 10, 26, 18], [23, 30, 26, 36], [11, 23, 18, 26], [30, 23, 37, 26], // 전시실 네 팔 (4칸)
    [14, 7, 21, 10], [27, 7, 34, 10], // 북쪽 복도 (A–B–C)
    [6, 13, 9, 20],   // A → D
    [39, 13, 42, 20], // C → F
    [4, 28, 7, 33],   // D → E
    [8, 36, 17, 38],  // E → H (3칸)
    [41, 28, 44, 34], // F → G
    [31, 37, 40, 40], // G → H
    [22, 2, 26, 3], [2, 22, 3, 26], [45, 22, 46, 26], // 탈출문 진입로 (북·서·동)
  ];
  const rooms = roomDefs.map(([, x0, y0, x1, y1]) => ({ x0: x0 * CELL, z0: y0 * CELL, x1: (x1 + 1) * CELL, z1: (y1 + 1) * CELL }));
  roomDefs.forEach(([, x0, y0, x1, y1]) => rect(x0, y0, x1, y1));
  corrDefs.forEach(([x0, y0, x1, y1]) => rect(x0, y0, x1, y1));

  const doors = [];
  const door = (name, list, dir) => {
    list.forEach(([x, y]) => (cells[y * W + x] = TILE.DOOR));
    const mx = list.reduce((s, c) => s + c[0], 0) / list.length;
    const my = list.reduce((s, c) => s + c[1], 0) / list.length;
    doors.push({ name, cells: list, center: { x: (mx + 0.5) * CELL, z: (my + 0.5) * CELL }, dir });
  };
  const span = (a, b, fn) => { const out = []; for (let i = a; i <= b; i++) out.push(...fn(i)); return out; };
  door('door.north', span(23, 25, (x) => [[x, 0], [x, 1]]), { x: 0, z: -1 });
  door('door.west', span(23, 25, (y) => [[0, y], [1, y]]), { x: -1, z: 0 });
  door('door.east', span(23, 25, (y) => [[W - 1, y], [W - 2, y]]), { x: 1, z: 0 });

  // 소품 (2026-11-30 사용자 "거대 나라에 들어온 소인처럼": 창을 뺀 소품이 모두 예전의 3배 — config/models.js).
  // 좌표는 월드 m. ART 표 = 부딪힘 치수(모델을 잘라 잰 값, 앞(+Z)이 ry 쪽을 봄):
  //   solid·h(윗면, 올라섬)·tall(총알·시야 막음)·under(밑 빈 높이 — 키가 이하면 밑으로 지나감, GameMap)
  //   parts: 밑으로 지나갈 때도 막는 다리·가로대·서랍장 [소품 기준 x, z, solid] → 그림 없는 'artpart' 소품
  // 방 크기는 그대로, 소품 수를 줄였다. 문·방 입구 앞(보스 지름 3.2m)은 비운다.
  const ART = {
    // 책상 6 × 3.66, 높이 3.54. 오른쪽(+x)은 서랍장(막힘), 가운데 무릎 자리 + 왼쪽은 다리만 → 밑(1.9m)으로 들어가 숨는다.
    //  막는 것: 서랍장 · 무릎 자리 뒤판 · 무릎 자리와 왼쪽 사이 옆판 · 왼쪽 끝 다리 둘
    desk: { solid: { hx: 3.0, hz: 1.83 }, tall: true, under: 1.9, parts: [
      [2.0, 0, { hx: 1.0, hz: 1.83 }], [0, -1.6, { hx: 1.0, hz: 0.23 }], [-1.15, 0, { hx: 0.12, hz: 1.83 }],
      [-2.8, -1.65, { r: 0.2 }], [-2.8, 1.65, { r: 0.2 }]] },
    // 큰 탁자 12 × 5.64, 높이 3.6. 밑 2.2m — 네 다리·양끝 가로대·가운데 긴 가로대(높이 0.7~1.6m) 때문에 앞·뒤 반쪽으로 나뉜다
    bigtable: { solid: { hx: 6.0, hz: 2.82 }, under: 2.2, parts: [
      [-5.1, -2.25, { r: 0.55 }], [5.1, -2.25, { r: 0.55 }], [-5.1, 2.25, { r: 0.55 }], [5.1, 2.25, { r: 0.55 }],
      [-5.15, 0, { hx: 0.45, hz: 1.7 }], [5.15, 0, { hx: 0.45, hz: 1.7 }], [0, 0, { hx: 4.6, hz: 0.42 }]] },
    // 이젤 2.9 × 3.0, 높이 6.6. 다리 넷 사이(받침대 높이 1.65m 밑)로 지나간다
    easel: { solid: { hx: 1.45, hz: 1.5 }, under: 1.65, parts: [[-1.2, 1.25, { r: 0.3 }], [1.2, 1.25, { r: 0.3 }], [-0.85, -1.25, { r: 0.3 }], [0.85, -1.25, { r: 0.3 }]] },
    // 의자 1.8 × 높이 2.6 (2026-12-01 새 모델). 다리 사이 틈 0.65m < 몸 폭 0.9 → 사용자: "엄폐물만" — 통째로 막고 올라서지도 못함
    stool: { solid: SOLID.stool },
    paintbucket: { solid: { r: 0.88 }, h: 1.58, tall: true },       // 1.8 × 1.58
    canvases: { solid: { hx: 2.4, hz: 1.85 }, h: 3.0, tall: true }, // 4.8 × 3.75, 높이 3.0
    bust: { solid: { hx: 1.5, hz: 1.35 }, tall: true },             // 받침대 위 흉상 5.7
    shelf: { solid: { hx: 3.0, hz: 3.1 }, tall: true },             // 문 열린 찬장 6 × 6.3 × 7.2
    dryrack: { solid: { hx: 3.0, hz: 1.5 }, tall: true },           // 그림 건조대 6 × 3.03, 높이 5.69 (2026-12-03)
    sink: { solid: { hx: 2.63, hz: 2.13 }, tall: true },            // 개수대 5.26 × 4.27, 조리대 3.42 · 수도꼭지 끝 5.4 (2026-12-03)
  };
  // 매다는 소품 (2026-12-03): 모델 높이(잰 값)와 위끝 높이(m). 천장 14m
  const ART_HANG = { lamp: 3.31, lampTop: 9.5, mobile: 6.0, mobileTop: 13.5 };
  const props = [];
  const place = (kind, x, z, ry = 0) => {
    const a = ART[kind];
    props.push({ kind, x, z, ry, solid: { ...a.solid }, ...(a.h !== undefined && { h: a.h }), ...(a.tall && { tall: true }), ...(a.under !== undefined && { under: a.under }) });
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (const [lx, lz, solid] of a.parts || []) props.push({ kind: 'artpart', x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, ry, solid: { ...solid } });
  };
  const S = 0, N = Math.PI, E = Math.PI / 2, Wd = -Math.PI / 2; // 앞(+Z)이 보는 방향: 남·북·동·서
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z); // (x,z) 에서 (tx,tz) 를 보는 ry

  // 창문: 바깥쪽 벽면에 붙여 방 안을 봄 (면 위치 = 칸 경계, 0.12m 띄움) — 창은 예전 크기 그대로
  const win = (wx, wz, ry) => props.push({ kind: 'artwindow', x: wx, z: wz, ry, y: 1.6 });
  win(14, 3 * CELL + 0.12, S); win(24, 3 * CELL + 0.12, S);   // A 북쪽 벽
  win(3 * CELL + 0.12, 17, E);                                // A 서쪽 벽
  win(76, 3 * CELL + 0.12, S); win(86, 3 * CELL + 0.12, S);   // C 북쪽 벽
  win(46 * CELL - 0.12, 17, Wd);                              // C 동쪽 벽
  win(3 * CELL + 0.12, 72, E);                                // E 서쪽 벽
  win(44, 46 * CELL - 0.12, N); win(52, 46 * CELL - 0.12, N); // H 남쪽 벽

  // 전시실 (26m): 가운데 거대 케이크 13.5m. 층마다 올라선다 — 그림 없는 원기둥 3개(caketier)가 충돌·윗면 높이.
  // 2026-11-30 사용자: 케이크를 빙 돌아 오르는 계단 → 마카롱 기둥(한 칸 1m 안팎, 점프 1.22m 로 오름).
  //  바닥에서 1·2·3·4m (케이크 옆, 남동쪽부터 시계 방향) → 1층 4.5 → 1층 위 5.5·6.5·7.5·8.5 → 2층 9.45 → 3층 10.35
  const cakeX = 49, cakeZ = 49;
  // 1층 둘레 딸기 6개 (모델을 잰 자리 — 케이크 ry 0.4 기준, 꼭대기 6.5m) → 그림 없는 충돌(cakeberry, 올라서지 못함 — 몸이 딸기를 뚫지 않게)
  const BERRIES = [[4.04, 3.0], [-0.64, 5.0], [-4.88, 1.52], [-2.29, -4.35], [2.3, -4.44], [4.89, -1.14]];
  props.push({ kind: 'cake', x: cakeX, z: cakeZ, ry: 0.4 });
  const TIERS = [[6.0, 4.5], [4.26, 9.45], [2.64, 10.35]]; // [반지름, 윗면] — 모델(13.5m)을 잰 값
  for (const [r, h] of TIERS) props.push({ kind: 'caketier', x: cakeX, z: cakeZ, ry: 0, solid: { r }, h, tall: true });
  props.push({ kind: 'caketier', x: cakeX, z: cakeZ, ry: 0, solid: { r: 1.25 }, tall: true }); // 꼭대기 큰 체리 (올라서지 못함 — 3층 둘레에 선다)
  for (const [dx, dz] of BERRIES) props.push({ kind: 'cakeberry', x: cakeX + dx, z: cakeZ + dz, ry: 0, solid: { r: 0.9 }, h: 6.5 });
  const around = (deg, dist) => ({ x: cakeX + Math.cos((deg * Math.PI) / 180) * dist, z: cakeZ + Math.sin((deg * Math.PI) / 180) * dist });
  let tint = 0;
  const macaron = (deg, dist, r, y, h) => props.push({ kind: 'macaron', ...around(deg, dist), ry: deg * 0.05, y, h, solid: { r }, tint: tint++ });
  // 2026-11-30 사용자: 1층 딸기와 겹친 하늘색 마카롱은 뺀다 (딸기만 줄이는 건 케이크와 한 덩어리 모델이라 이음새가 찢어져 못 함).
  //  → 바닥 기둥을 6m 까지 (케이크 옆, 딸기에 안 닿게 반지름 7.0) → 1층 위 마카롱 7·8·9 (두 딸기 사이, 반지름 5.0) → 2층 9.45 → 3층 10.35
  [1, 2, 3, 4, 5, 6].forEach((h, i) => { if (i === 4) tint++; macaron(30 + i * 15, 7.0, 0.85, 0, h); }); // 하늘색(4번 색)은 건너뜀
  [7, 8, 9].forEach((h, i) => macaron(117 + i * 13, 5.0, 0.55, TIERS[0][1], h));
  // 전시실 네 모서리 (네 팔 입구 사이): 이젤·흉상·캔버스·물감통 — 케이크를 본다
  place('easel', 40.5, 40.5, face(40.5, 40.5, cakeX, cakeZ));
  place('bust', 58, 40.5, face(58, 40.5, cakeX, cakeZ));
  place('canvases', 40.5, 58, face(40.5, 58, cakeX, cakeZ));
  place('paintbucket', 59, 59, 0.4);

  // A 미술실 1: 책상 2 (무릎 자리가 남쪽) + 의자, 남서쪽 이젤, 물감통
  place('desk', 12, 13, S); place('desk', 21.5, 13, S);
  place('stool', 12, 17.6, 0.3); place('stool', 21.5, 17.6, 1.2);
  place('easel', 9, 24.5, face(9, 24.5, 18, 18));
  place('paintbucket', 27, 9, 0.7);
  // B 현관: 북쪽 문 안쪽 양옆 캔버스 더미 (대칭) + 물감통
  place('canvases', 43.9, 9.5, E); place('canvases', 54.1, 9.5, Wd);
  place('paintbucket', 44, 12.9, 1.9);
  // C 미술실 2: 큰 탁자 가운데 + 남쪽 의자, 이젤, 물감통
  place('bigtable', 80, 14, S);
  place('stool', 76.5, 19.8, 0.5); place('stool', 83.5, 19.8, 2.0); place('stool', 71.4, 14, 1.1);
  place('easel', 89, 24.5, face(89, 24.5, 80, 14));
  place('paintbucket', 90, 9, 2.4);
  // D 그림 교실 (문·입구가 넷 — 가운데 길은 비움): 북쪽 두 모서리 이젤, 남동 모서리 흉상(모델), 의자
  place('easel', 9, 43.5, face(9, 43.5, 20.5, 56)); place('easel', 21, 43.5, face(21, 43.5, 20.5, 56));
  place('bust', 20.5, 56, face(20.5, 56, 15, 44));
  place('stool', 8, 56.5, 0.9);
  // E 캔버스 창고 (막다른 방): 벽가 캔버스 더미 둘 + 물감통 — 보스 지나갈 폭은 비움
  place('canvases', 9, 75.5, S); place('canvases', 8, 70, E);
  place('paintbucket', 16, 68.5, 0.2);
  // F 동쪽 방: 남서쪽 책상(무릎 자리가 북쪽) · 남동쪽 흉상 · 북서쪽 이젤
  place('desk', 78.5, 55.6, N);
  place('bust', 89.5, 56.2, face(89.5, 56.2, 80, 47));
  place('easel', 77.5, 43.5, face(77.5, 43.5, 86, 50));
  // G 재료 창고 (막다른 방): 큰 찬장 + 물감통 무더기
  place('shelf', 88.5, 76.6, Wd);
  place('paintbucket', 82.4, 78.4, 0.3); place('paintbucket', 84.3, 79.0, 1.4);
  // H 조소실: 큰 탁자 + 의자, 남쪽 벽 흉상 둘·가운데 캔버스, 서쪽 벽 이젤
  place('bigtable', 49, 83, S);
  place('stool', 41, 81, 0.8); place('stool', 57.5, 84.6, 2.2);
  place('bust', 38, 88.5, N); place('bust', 60, 88.5, N);
  place('canvases', 49, 90, N);
  place('easel', 37, 82, E);

  // ☆ 소품 (2026-12-03 사용자 답 — HANDOFF). 부딪힘 없는 장식은 solid 없이 (방장 충돌·미니맵이 무시)
  // 천장 조명: 큰 방(A·B·C·D·F·H) 가운데 천장에 하나씩. 모빌: 전시실 네 모서리(이젤·흉상·캔버스·물감통 위) 천장.
  //  hang = 모델 높이(PalaceBuilder 가 위끝 top 에서 아래로 걸고 천장까지 줄), upper = 1인칭에만 (술래 탑뷰를 안 가림)
  const hangLamp = (x, z) => props.push({ kind: 'artlamp', x, z, ry: 0, hang: ART_HANG.lamp, top: ART_HANG.lampTop, upper: true });
  [[18, 17], [49, 14], [80, 17], [15, 49], [83, 49], [49, 82]].forEach(([x, z]) => hangLamp(x, z));
  for (const [x, z] of [[40.5, 40.5], [58, 40.5], [40.5, 58], [59, 59]]) {
    props.push({ kind: 'mobile', x, z, ry: face(x, z, cakeX, cakeZ), hang: ART_HANG.mobile, top: ART_HANG.mobileTop, upper: true });
  }
  // 그림 건조대: 미술실 1·2 남쪽 벽 (서·동쪽 벽엔 창·이젤이 있어서) — 두 방이 좌우 대칭, 선반이 방 안(북)을 봄
  place('dryrack', 25.5, 26.4, N); place('dryrack', 72.5, 26.4, N);
  // 개수대: 미술실 1 북서쪽 모서리 (북쪽 벽, 창 옆) — 서랍이 방 안(남)을 봄
  place('sink', 8.75, 8.25, S);
  // 책상·큰 탁자 위 장식 (팔레트·붓 물통·크레파스 상자, 2~3개씩). 좌표는 소품 기준 [x, z, 종류, 돌림] — 책상은 앞쪽(+z) 작업면만
  // (뒤쪽은 선반, 오른쪽 앞은 모델의 붓 컵), 높이는 모델을 잰 윗면: 책상 작업면 2.23 · 큰 탁자 3.62
  const TOP_Y = { desk: 2.23, bigtable: 3.62 };
  const onTop = (kind, x, z, ry, items) => {
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (const [lx, lz, deco, r] of items) props.push({ kind: deco, x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, ry: ry + r, y: TOP_Y[kind] });
  };
  onTop('desk', 12, 13, S, [[-1.9, 0.9, 'palette', 0.3], [-0.2, 0.7, 'brushjar', 0]]);
  onTop('desk', 21.5, 13, S, [[-2.1, 0.8, 'crayons', -0.4], [-0.6, 1.0, 'palette', 2.2], [0.6, 0.6, 'brushjar', 0.5]]);
  onTop('desk', 78.5, 55.6, N, [[-1.6, 0.8, 'brushjar', 1.0], [0.1, 0.9, 'crayons', 0.2]]);
  onTop('bigtable', 80, 14, S, [[-3.5, 0.6, 'palette', -0.5], [-1.0, -1.2, 'brushjar', 0], [2.2, 0.9, 'crayons', 0.7]]);
  onTop('bigtable', 49, 83, S, [[-2.8, -0.8, 'crayons', 1.1], [0.8, 1.0, 'palette', 0.9]]);

  const roomCenters = roomDefs.map(([, x0, y0, x1, y1]) => ({ x: ((x0 + x1 + 1) / 2) * CELL, z: ((y0 + y1 + 1) / 2) * CELL }));
  roomCenters[0] = { x: 49, z: 59 }; // 전시실 가운데는 케이크 속 → 남쪽 빈자리 (시작 지점)
  const map = new GameMap({
    id: 'artroom',
    name: 'map.artroom',
    w: W,
    h: H,
    cells,
    spawn: { x: 49, z: 59 }, // 전시실 남쪽 (가운데는 거대 케이크 — 남쪽 팔 입구 앞)
    doors,
    torches: [],
    roomCenters,
    rooms,
    props,
  });
  // 방 가운데가 거대 소품(케이크·큰 탁자·찬장) 속이면 가장 가까운 빈 바닥으로 (몬스터가 돌아다닐 목표점)
  map.roomCenters = roomCenters.map((c) => nearestFloor(map, c));
  return map;
}

// (x,z) 에서 가장 가까운 빈 바닥 (0.5m 간격 고리로 넓혀 찾음, 몸이 들어갈 1m 여유)
function nearestFloor(map, c) {
  const free = (x, z) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => map.isFloor(x + dx, z + dz));
  for (let r = 0; r <= 12; r += 0.5) {
    for (let k = 0, n = Math.max(1, Math.round(r * 8)); k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (free(x, z)) return { x, z };
    }
  }
  return c;
}

export const MAPS = {
  palace: buildPalace, // 대마왕의 궁전 (원통 홀)
  maze: buildMaze,     // 어둠의 미로 성채 (지하 성채·감옥 미로)
  artroom: buildArtRoom, // 햇살 미술실 (낮, 밝고 귀여운 — 2026-11-30 임시 맵)
  dungeon: buildDungeon, // 예전 맵 (로비에서 고를 수 없음 — 테스트용)
};

// 로비에서 고를 수 있는 맵 (순서 = 버튼 순서)
export const PLAYABLE_MAP_IDS = ['palace', 'maze', 'artroom'];

// 탈출문 앞 통로를 양옆으로 extra 칸씩 넓힌다 (2026-12-02 — 문틀이 통로보다 넓어 옆벽에 파묻히던 것).
// 문에서 안쪽으로 한 줄씩 가며 통로 양옆 벽 칸을 바닥으로 — 양옆이 이미 바닥(방에 닿음)이면 멈춘다.
// 넓힌 칸 바깥이 바닥이면(다른 길과 붙어 버림) 그쪽은 넓히지 않는다. 넓힌 폭(m)은 door.approach 에 (문틀 크기 맞춤).
function widenApproach(cells, W, H, d, extra) {
  const inX = -d.dir.x, inZ = -d.dir.z; // 방 쪽
  const along = d.dir.z !== 0; // 문이 가로(북·남)면 통로 폭은 x 방향
  const perp = d.cells.map((c) => (along ? c[0] : c[1]));
  const a = Math.min(...perp), b = Math.max(...perp);
  const depth = d.cells.map((c) => (along ? c[1] : c[0]));
  let row = inZ + inX > 0 ? Math.max(...depth) + 1 : Math.min(...depth) - 1; // 문 바로 앞 줄
  const step = inZ + inX > 0 ? 1 : -1;
  const at = (p, r) => (along ? r * W + p : p * W + r);
  const inside = (p, r) => p >= 0 && r >= 0 && (along ? p < W && r < H : p < H && r < W);
  const first = row;
  for (let k = 0; k < 14; k++, row += step) {
    if (!inside(a, row) || !inside(b, row)) break;
    let corridor = true;
    for (let p = a; p <= b; p++) if (cells[at(p, row)] !== TILE.FLOOR) corridor = false;
    if (!corridor) break;
    const left = a - extra, right = b + extra;
    if (cells[at(left, row)] === TILE.FLOOR && cells[at(right, row)] === TILE.FLOOR) break; // 방에 닿음
    for (const [lo, hi, beyond] of [[left, a - 1, left - 1], [b + 1, right, right + 1]]) {
      if (!inside(beyond, row) || cells[at(beyond, row)] === TILE.FLOOR) continue; // 바깥에 벽 한 칸은 남긴다
      for (let p = lo; p <= hi; p++) if (cells[at(p, row)] === TILE.WALL) cells[at(p, row)] = TILE.FLOOR;
    }
  }
  // 문 바로 앞 줄의 실제 빈 폭 (원래부터 넓었던 통로 포함)
  let lo = a, hi = b;
  while (inside(lo - 1, first) && cells[at(lo - 1, first)] === TILE.FLOOR) lo--;
  while (inside(hi + 1, first) && cells[at(hi + 1, first)] === TILE.FLOOR) hi++;
  d.approach = (hi - lo + 1) * CELL;
}

// 레버 문 한 줄: along 'x' = 가로 줄(y = at, x = a..b), 'z' = 세로 줄(x = at, y = a..b).
// 레버 [벽 칸 cx, cy, 법선 nx, nz] → 벽 칸의 바닥 쪽 면 위 점
function gateRow({ along, a, b, at, levers }) {
  const cells = [];
  for (let k = a; k <= b; k++) cells.push(along === 'x' ? [k, at] : [at, k]);
  const mid = (a + b + 1) / 2, c = at + 0.5;
  return {
    cells,
    along,
    center: along === 'x' ? { x: mid * CELL, z: c * CELL } : { x: c * CELL, z: mid * CELL },
    span: (b - a + 1) * CELL,
    levers: levers.map(([cx, cy, nx, nz]) => ({ x: (cx + 0.5 + nx * 0.5) * CELL, z: (cy + 0.5 + nz * 0.5) * CELL, nx, nz, cx, cy })),
  };
}

export function createMap(id) {
  const build = MAPS[id] || MAPS.palace;
  return build();
}
