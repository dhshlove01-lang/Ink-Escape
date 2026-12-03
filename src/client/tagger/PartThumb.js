import { PART_KEYS } from '../../shared/judge/detectors/parts.js';

// 술래 미리보기의 작은 부위 그림 (2026-12-03 사용자 "1번 — 옆 작은 미리보기"): 게임이 그림을 어떻게 이해했는지 부위마다 색으로.
// 도화지 위에는 아무것도 덮지 않는다 (그리는 데 방해되지 않게). 판정 결과(traits.partMap)를 그대로 칠할 뿐 (모양만, SRP).
export const PART_COLORS = { body: '#8f8a9c', head: '#f0963c', arm: '#4f8cff', leg: '#34c46a', wing: '#f5c518', spike: '#ff4d5e', ear: '#b06cff' };

export class PartThumb {
  constructor(size = 64) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'part-thumb';
    this.canvas.width = this.canvas.height = size;
    this.rgb = PART_KEYS.map((k) => (k ? hexRgb(PART_COLORS[k]) : null));
  }

  draw(partMap, N) {
    const S = this.canvas.width;
    const g = this.canvas.getContext('2d');
    g.clearRect(0, 0, S, S);
    if (!partMap) return;
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const c = this.rgb[partMap[i]];
      if (!c) continue;
      img.data.set([c[0], c[1], c[2], 255], i * 4);
    }
    // 격자(N) → 작은 그림(S): 한 번 그린 뒤 줄여서 (부드럽게)
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = N;
    tmp.getContext('2d').putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(tmp, 0, 0, S, S);
  }
}

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
