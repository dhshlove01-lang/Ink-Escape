// 토끼 모자·목도리 색 바꾸기 (2026-12-01 사용자: 플레이어 4명 모두 토끼, 모자·목도리 색만 1P 빨강·2P 노랑·3P 초록·4P 파랑).
// 토끼 그림(3D 모델 텍스처·초상화·쓰러짐 그림)에서 주황 노랑(모자·목도리)만 골라 색상(hue)만 바꾸고 명암은 그대로 둔다.
// 흰 털·분홍 귀·갈색 눈은 채도·밝기가 달라 안 건드린다. 결과는 이미지마다·색마다 한 번만 만들어 둔다.

const HUE = { from: 15, to: 60, soft: 8 }; // 바꿀 색 범위(도) — 원래 모자는 약 38°
const SAT = [0.32, 0.48]; // 이 채도 사이에서 점점 (흰 털·연분홍은 안 바뀜)
const VAL = [0.32, 0.46]; // 이 밝기 사이에서 점점 (어두운 갈색 눈동자는 안 바뀜)

const smooth = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

function rgb2hsv(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max];
}

function hsv2rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r + m, g + m, b + m];
}

/** RGBA 바이트 배열(가로 w · 세로 h)의 모자·목도리 색을 hex 색으로 (그 자리에서) */
export function tintHatPixels(data, hex, w = 0, h = 0) {
  const [th, ts] = rgb2hsv(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
  const n = data.length / 4;
  const wt = new Float32Array(n);
  for (let i = 0, k = 0; i < data.length; i += 4, k++) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const [hh, s, v] = rgb2hsv(r, g, b);
    const wh = smooth(hh, HUE.from - HUE.soft, HUE.from) * (1 - smooth(hh, HUE.to, HUE.to + HUE.soft));
    const ww = wh * smooth(s, SAT[0], SAT[1]) * smooth(v, VAL[0], VAL[1]);
    wt[k] = ww;
    if (ww <= 0) continue;
    // 명암(v)은 그대로, 채도는 원래와 목표 중 큰 쪽 (파랑·초록도 또렷하게)
    const [nr, ng, nb] = hsv2rgb(th, Math.max(s, ts * 0.9), v);
    data[i] = Math.round((r + (nr - r) * ww) * 255);
    data[i + 1] = Math.round((g + (ng - g) * ww) * 255);
    data[i + 2] = Math.round((b + (nb - b) * ww) * 255);
  }
  if (w && h) {
    growEdges(data, wt, w, h, th);
    fillSpecks(data, wt, w, h);
  }
}

// 모자 조각 가장자리의 연한 주황(주황과 흰 털·검은 틈이 섞인 테두리) — 채도·밝기가 범위 밖이라 안 바뀌고,
// 3D 에서 텍스처를 섞어 그릴 때 모자 위에 흰 점처럼 비쳤다 (2026-12-01 사용자). 모자 바로 옆(EDGE_PX 칸)의
// 주황 기운이 있는 픽셀은 색상만 목표 색으로 (명암·채도는 그 픽셀 것 — 흰 털 쪽은 원래도 거의 흰색이라 그대로 흰색)
const EDGE_PX = 3;
function growEdges(data, wt, w, h, th) {
  for (let pass = 0; pass < EDGE_PX; pass++) {
    const add = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x;
      if (wt[k] >= 0.5) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (wt[k + dy * w + dx] >= 0.5) { near = true; break; }
      if (!near) continue;
      const i = k * 4;
      const [hh, s, v] = rgb2hsv(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      const warm = hh >= HUE.from - HUE.soft && hh <= HUE.to + HUE.soft && s >= 0.06; // 주황 기운
      if (!warm && v > 0.3) continue; // 흰 털·분홍 등은 그대로 (어두운 틈 테두리만 같이)
      const [nr, ng, nb] = hsv2rgb(th, s, v);
      data[i] = Math.round(nr * 255);
      data[i + 1] = Math.round(ng * 255);
      data[i + 2] = Math.round(nb * 255);
      add.push(k);
    }
    if (!add.length) break;
    for (const k of add) wt[k] = 0.6;
  }
}

// 모자 안의 작은 흰·연한 점 메우기 (2026-12-01 사용자: "흰색 점들 안 보이게 깔끔하게").
// 원래 주황 모자 안에도 밝은 점(회색 테두리가 둘린 작은 흰 동그라미·빛 반사)이 있어 색이 안 바뀌고 흰 점으로 남았다 →
// 둘레 (2R+1)² 칸 중 SPECK_FILL 비율 이상이 모자인 픽셀은 둘레 모자 색의 평균으로 채운다. 모자 조각의 가장자리(털과 맞닿은 곳)는
// 둘레의 절반쯤만 모자라 안 건드린다 → 털로 색이 번지지 않는다. 되풀이하면 점이 바깥부터 한 겹씩 메워진다.
// 텍스처가 커서(1024²) 칸마다 둘레를 세지 않고 누적 합(summed-area table)으로 한 번에 센다.
const SPECK_R = 4;
const SPECK_FILL = 0.62;
const SPECK_PASSES = 6;
function fillSpecks(data, wt, w, h) {
  const W1 = w + 1;
  const cnt = new Float64Array(W1 * (h + 1)), sr = new Float64Array(cnt.length), sg = new Float64Array(cnt.length), sb = new Float64Array(cnt.length);
  const area = (A, x0, y0, x1, y1) => A[y1 * W1 + x1] - A[y0 * W1 + x1] - A[y1 * W1 + x0] + A[y0 * W1 + x0];
  const need = SPECK_FILL * ((2 * SPECK_R + 1) ** 2 - 1);
  for (let pass = 0; pass < SPECK_PASSES; pass++) {
    // 누적 합: 모자 픽셀 수와 그 색의 합
    for (let y = 0; y < h; y++) {
      let c = 0, r = 0, g = 0, b = 0;
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        if (wt[k] >= 0.5) {
          c++;
          r += data[k * 4];
          g += data[k * 4 + 1];
          b += data[k * 4 + 2];
        }
        const o = (y + 1) * W1 + x + 1, up = y * W1 + x + 1;
        cnt[o] = cnt[up] + c;
        sr[o] = sr[up] + r;
        sg[o] = sg[up] + g;
        sb[o] = sb[up] + b;
      }
    }
    const fill = [];
    for (let y = SPECK_R; y < h - SPECK_R; y++) for (let x = SPECK_R; x < w - SPECK_R; x++) {
      const k = y * w + x;
      if (wt[k] >= 0.5) continue;
      const x0 = x - SPECK_R, y0 = y - SPECK_R, x1 = x + SPECK_R + 1, y1 = y + SPECK_R + 1;
      const n = area(cnt, x0, y0, x1, y1);
      if (n < need) continue;
      fill.push(k, area(sr, x0, y0, x1, y1) / n, area(sg, x0, y0, x1, y1) / n, area(sb, x0, y0, x1, y1) / n);
    }
    if (!fill.length) break;
    for (let f = 0; f < fill.length; f += 4) {
      const k = fill[f];
      data[k * 4] = Math.round(fill[f + 1]);
      data[k * 4 + 1] = Math.round(fill[f + 2]);
      data[k * 4 + 2] = Math.round(fill[f + 3]);
      wt[k] = 1;
    }
  }
}

const cache = new WeakMap(); // 원본 이미지 → Map(hex → canvas)

/** 이미지(HTMLImage·ImageBitmap·canvas)를 모자 색만 바꾼 캔버스로 (같은 이미지·색은 한 번만 만든다) */
export function tintedHatImage(img, hex) {
  if (!img || !img.width) return img;
  let byHex = cache.get(img);
  if (!byHex) cache.set(img, (byHex = new Map()));
  let c = byHex.get(hex);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  tintHatPixels(d.data, hex, c.width, c.height);
  g.putImageData(d, 0, 0);
  byHex.set(hex, c);
  return c;
}
