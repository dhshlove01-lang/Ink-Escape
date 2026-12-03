import { rasterize, silhouette } from './StrokeRasterizer.js';

// 그림을 "특징(features)"으로 바꾸고, 등록된 감지기(detector)들에게 형태 판정을 맡긴다.
// 새 형태 규칙은 감지기를 하나 더 만들어 넣으면 된다 (이 파일은 고치지 않는다 — OCP).
//
// 감지기 인터페이스: { detect(features, traitsSoFar) => 부분 traits 객체 }

export class DrawingAnalyzer {
  constructor({ grid, colorCount, detectors }) {
    this.N = grid;
    this.colorCount = colorCount;
    this.detectors = detectors;
  }

  analyze(strokes) {
    const N = this.N;
    const grid = rasterize(strokes, N);
    const colorCounts = new Array(this.colorCount).fill(0);
    let filled = 0;
    let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const c = grid[y * N + x];
        if (!c) continue;
        filled++;
        colorCounts[c]++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    const areaPct = (filled / (N * N)) * 100;
    if (!filled) {
      return { empty: true, areaPct: 0, colorCounts, traits: {} };
    }

    const sil = silhouette(grid, N);
    let silArea = 0;
    for (let i = 0; i < N * N; i++) if (sil[i]) silArea++;

    const features = {
      N, grid, sil, silArea, filled, areaPct, colorCounts,
      bbox: { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 },
    };

    const traits = {};
    for (const d of this.detectors) Object.assign(traits, d.detect(features, traits));

    return {
      empty: false,
      areaPct,
      colorCounts,
      bbox: features.bbox,
      extent: Math.max(features.bbox.w, features.bbox.h) / N,
      traits,
    };
  }
}
