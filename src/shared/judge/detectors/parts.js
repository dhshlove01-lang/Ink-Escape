// 부위 판정 (2026-12-03 사용자 "날개라고 그렸는데 돌진, 생각도 안 했는데 날고" → "기준을 빡빡하게 잘 잡아서").
// 그림을 몸통·머리·팔·다리·날개·가시·귀(뿔)로 나눈다. 날개·가시·팔 감지기가 이 결과만 보고 능력을 정한다.
//
// 방법 (시범: art/prototypes/part_detect, 수치: balance.judge.parts)
//  1. 실루엣 각 칸에서 가장자리까지 거리 D (= 그 자리 두께의 반). 가장 두꺼운 곳 R.
//  2. 몸통 = 가장 두꺼운 덩어리(D ≥ core·R)를 그 두께의 원으로 채운 곳 — 가는 가지는 빠진다
//  3. 나머지 가지마다 뿌리(몸통에 닿는 곳)·끝·길이 L·가장 두꺼운 곳 W 를 재서
//     몸 위쪽 둥근 덩어리 = 머리 / 아래쪽까지 내려감 = 다리 / 짧고 뾰족 = 가시 / 넓적하고 길쭉 = 날개 / 가운데 위로 곧게 = 귀·뿔 / 나머지 = 팔
//     (날개 끝 들쭉날쭉함·다리 끝은 그 가지의 일부라 가시로 세지 않는다)
//     앞뒤 보고 고치기: 가시가 온몸에 나 있으면 아래 가시도 가시 · 날개에 붙은 작은 조각은 날개
//  4. 붙여 그린 다리·팔 여러 개는 끝 갈래 수로 센다

export const PART = { NONE: 0, BODY: 1, HEAD: 2, ARM: 3, LEG: 4, WING: 5, SPIKE: 6, EAR: 7 };
export const PART_KEYS = ['', 'body', 'head', 'arm', 'leg', 'wing', 'spike', 'ear'];

const INF = 1e20;

// 정확한 유클리드 거리 (Felzenszwalb). target 인 칸까지의 거리를 모든 칸에 — 격자 128 에서 1ms 안팎
export function distanceTo(target, N) {
  const f = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) f[i] = target[i] ? 0 : INF;
  const col = new Float64Array(N), out = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
  const pass = (get, set) => {
    for (let a = 0; a < N; a++) {
      for (let q = 0; q < N; q++) col[q] = get(a, q);
      dt1(col, out, v, z, N);
      for (let q = 0; q < N; q++) set(a, q, out[q]);
    }
  };
  pass((x, y) => f[y * N + x], (x, y, d) => (f[y * N + x] = d));
  pass((y, x) => f[y * N + x], (y, x, d) => (f[y * N + x] = d));
  const d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = Math.sqrt(f[i]);
  return d;
}

function dt1(f, d, v, z, n) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) {
      const p = v[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s <= z[k] && k > 0) k--;
      else break;
    }
    if (s <= z[k]) {
      v[0] = q;
      z[0] = -INF;
      z[1] = INF;
      k = 0;
      continue;
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
}

// 8방향 이어진 덩어리 번호 (0 = 없음). 반환 [번호 격자, 개수]
export function components(mask, N) {
  const lab = new Int32Array(N * N);
  const stack = new Int32Array(N * N);
  let n = 0;
  for (let i = 0; i < N * N; i++) {
    if (!mask[i] || lab[i]) continue;
    n++;
    let sp = 0;
    stack[sp++] = i;
    lab[i] = n;
    while (sp) {
      const c = stack[--sp];
      const cx = c % N, cy = (c / N) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= N) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx;
          if (x < 0 || x >= N) continue;
          const j = y * N + x;
          if (mask[j] && !lab[j]) {
            lab[j] = n;
            stack[sp++] = j;
          }
        }
      }
    }
  }
  return [lab, n];
}

// 가지를 따라간 뿌리 → 가장 먼 끝 거리 (칸). 직선 거리보다 구불구불한 촉수를 제대로 잰다.
// 가로·세로 한 칸 2, 대각선 3 (≈ 1 : 1.5) 으로 재고 2 로 나눈다
export function pathLength(px, toBody, N) {
  const idx = new Map();
  px.forEach((i, k) => idx.set(i, k));
  const dist = new Int32Array(px.length).fill(-1);
  const buckets = [[]];
  px.forEach((i, k) => {
    if (toBody[i] <= 1.5) (dist[k] = 0), buckets[0].push(k);
  });
  let far = 0;
  for (let d = 0; d < buckets.length; d++) {
    for (const k of buckets[d] || []) {
      if (dist[k] !== d) continue;
      far = d;
      const i = px[k], x = i % N, y = (i / N) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const k2 = idx.get((y + dy) * N + x + dx);
          if (k2 === undefined || x + dx < 0 || x + dx >= N) continue;
          const nd = d + (dx && dy ? 3 : 2);
          if (dist[k2] !== -1 && dist[k2] <= nd) continue;
          dist[k2] = nd;
          (buckets[nd] ||= []).push(k2);
        }
    }
  }
  return far / 2;
}

export class PartDetector {
  constructor(cfg) {
    this.c = cfg.parts;
  }

  detect(f) {
    const { sil, N } = f;
    const c = this.c;
    const NN = N * N;
    const notSil = new Uint8Array(NN);
    for (let i = 0; i < NN; i++) notSil[i] = sil[i] ? 0 : 1;
    const D = distanceTo(notSil, N);
    let R = 0, top = 0;
    for (let i = 0; i < NN; i++) if (sil[i] && D[i] > R) (R = D[i]), (top = i);
    const map = new Uint8Array(NN);
    const counts = { head: 0, arm: 0, leg: 0, wing: 0, spike: 0, ear: 0 };
    if (R < 1) return { parts: counts, partMap: map, armRatio: 0 };

    // 몸통: 가장 두꺼운 덩어리(씨앗) 하나를 그 두께(r)의 원으로 채운 곳
    const r = c.core * R;
    const coreMask = new Uint8Array(NN);
    for (let i = 0; i < NN; i++) coreMask[i] = sil[i] && D[i] >= r ? 1 : 0;
    const [clab] = components(coreMask, N);
    const seed = clab[top];
    for (let i = 0; i < NN; i++) coreMask[i] = clab[i] === seed ? 1 : 0;
    const toCore = distanceTo(coreMask, N);
    const body = new Uint8Array(NN);
    let bx0 = N, bx1 = -1, by0 = N, by1 = -1, bsx = 0, bn = 0;
    for (let i = 0; i < NN; i++) {
      if (!sil[i]) continue;
      const x = i % N, y = (i / N) | 0;
      if (toCore[i] > r) continue;
      body[i] = 1;
      map[i] = PART.BODY;
      bsx += x;
      bn++;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
    const bcx = bsx / bn, halfW = (bx1 - bx0 + 1) / 2;

    // 가지들
    const branch = new Uint8Array(NN);
    for (let i = 0; i < NN; i++) branch[i] = sil[i] && !body[i] ? 1 : 0;
    const [blab, bcount] = components(branch, N);
    const toBody = distanceTo(body, N);
    const groups = Array.from({ length: bcount + 1 }, () => []);
    for (let i = 0; i < NN; i++) if (blab[i]) groups[blab[i]].push(i);

    // 1) 가지마다 재기 + 1차 분류
    const byc = (by0 + by1) / 2;
    const recs = [];
    for (let g = 1; g <= bcount; g++) {
      const px = groups[g];
      let ax = 0, ay = 0, an = 0, W = 0, sy = 0, ymax = 0;
      for (const i of px) {
        const y = (i / N) | 0;
        sy += y;
        if (y > ymax) ymax = y;
        if (D[i] > W) W = D[i];
        if (toBody[i] <= 1.5) (ax += i % N), (ay += y), an++;
      }
      if (px.length < c.minArea || !an) {
        recs.push({ px, kind: PART.BODY });
        continue;
      }
      ax /= an;
      ay /= an;
      const my = sy / px.length;
      let L = 0, ty = ay;
      const dist = new Float32Array(px.length);
      px.forEach((i, k) => {
        const d = Math.hypot((i % N) - ax, ((i / N) | 0) - ay);
        dist[k] = d;
        if (d > L) (L = d), (ty = (i / N) | 0);
      });
      L = Math.max(1, L);
      const dy = (ty - ay) / L;
      const short = L < c.shortLen * R, sharp = L >= c.spikeSharp * W, round = L < c.headRound * W;
      let kind;
      if (L < c.minLen * R || an / L > c.sliver) kind = PART.BODY; // 아주 짧거나, 몸통에 길게 붙은 얇은 조각(길쭉한 몸 끝)
      else if (round && W > c.headW * R && my < byc) kind = PART.HEAD; // 몸 위쪽 둥근 덩어리 (옆모습 머리 포함)
      else if ((ty - by1) / R > c.legBelow && dy > c.legDown) kind = PART.LEG; // 몸통 아래로 내려감
      else if (short && sharp) kind = PART.SPIKE;
      else if (W >= c.wingW * R && (my - ay) / L < c.wingHang && !round) kind = PART.WING; // 넓적·길쭉, 덩어리가 뿌리보다 처지지 않음
      else if (short) kind = PART.BODY; // 짧고 뭉툭한 혹 = 몸통 일부
      else if (dy < c.earUp && Math.abs(ax - bcx) < c.earCenter * halfW) kind = PART.EAR;
      else kind = PART.ARM;
      recs.push({ px, dist, L, ay, ymax, kind, spiky: short && sharp, m: { L: L / R, W: W / R, fat: px.length / (L * L), dy, hang: (my - ay) / L, below: (ty - by1) / R, root: an / L } });
    }
    // 2) 앞뒤 보고 고치기
    //  가시가 온몸에 나 있으면(위·옆 가시가 spikeBody 개 이상) 아래로 난 짧고 뾰족한 것도 다리가 아니라 가시
    if (recs.filter((q) => q.kind === PART.SPIKE).length >= c.spikeBody) for (const q of recs) if (q.kind === PART.LEG && q.spiky) q.kind = PART.SPIKE;
    //  날개에 붙은 작은 조각(깃털 끝이 몸통에 잘려 떨어진 것)은 날개
    const wingMask = new Uint8Array(NN);
    let wingArea = 0;
    for (const q of recs) if (q.kind === PART.WING) for (const i of q.px) (wingMask[i] = 1), wingArea++;
    if (wingArea) {
      const toWing = distanceTo(wingMask, N);
      for (const q of recs) if (q.kind !== PART.WING && q.kind !== PART.HEAD && q.px.length < c.wingBit * wingArea && q.px.some((i) => toWing[i] <= 2)) q.kind = PART.WING;
    }
    // 3) 칠하고 세기
    let armRatio = 0;
    for (const q of recs) {
      for (const i of q.px) map[i] = q.kind;
      if (q.kind === PART.BODY) continue;
      const n = q.kind === PART.ARM || q.kind === PART.LEG || q.kind === PART.SPIKE ? this.tips(q.px, q.dist, q.L, q.ay, q.ymax, q.kind, N) : 1;
      counts[PART_KEYS[q.kind]] += n;
      if (q.kind === PART.ARM) armRatio = Math.max(armRatio, pathLength(q.px, toBody, N) / R); // 구불구불한 촉수도 제 길이로
    }
    counts.head = Math.min(1, counts.head);
    const branches = recs.filter((q) => q.m).map((q) => ({ kind: PART_KEYS[q.kind], ...q.m }));
    return { parts: counts, partMap: map, armRatio, branches };
  }

  // 한 가지의 끝 갈래 수 (붙여 그린 다리 여러 개): 둘레 tipBox 칸 안에서 뿌리에서 가장 먼 점 = 끝, 가까운 끝끼리 하나로.
  // 다리는 뿌리보다 아래 끝만 (꺾인 무릎은 빼고)
  tips(px, dist, L, ay, ymax, kind, N) {
    const c = this.c;
    const B = c.tipBox;
    const idx = new Map();
    px.forEach((i, k) => idx.set(i, k));
    const isTip = new Uint8Array(N * N);
    const downOnly = kind === PART.LEG && ymax - ay > 0.5 * L;
    const minY = ay + 0.3 * (ymax - ay);
    px.forEach((i, k) => {
      if (dist[k] <= c.tipFar * L) return;
      const x = i % N, y = (i / N) | 0;
      if (downOnly && y <= minY) return;
      for (let yy = Math.max(0, y - B); yy <= Math.min(N - 1, y + B); yy++)
        for (let xx = Math.max(0, x - B); xx <= Math.min(N - 1, x + B); xx++) {
          const k2 = idx.get(yy * N + xx);
          if (k2 !== undefined && dist[k2] > dist[k] + 1e-6) return;
        }
      for (let yy = Math.max(0, y - 2); yy <= Math.min(N - 1, y + 2); yy++)
        for (let xx = Math.max(0, x - 2); xx <= Math.min(N - 1, x + 2); xx++) isTip[yy * N + xx] = 1;
    });
    return Math.max(1, components(isTip, N)[1]);
  }
}
