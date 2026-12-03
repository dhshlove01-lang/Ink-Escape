// 시범 그림 4장 (512 도화지, 획 = {c, w, p}) → 지금 게임 판정 + 격자·실루엣을 json 으로
import { createJudge } from '../../../src/shared/judge/Judge.js';
import { rasterize, silhouette } from '../../../src/shared/judge/StrokeRasterizer.js';
import { BALANCE } from '../../../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../../../src/shared/attributes.js';
import { writeFileSync } from 'fs';

const ell = (cx, cy, rx, ry, n = 40) => { const p = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } return p; };
const line = (...pts) => pts.flat();
const S = (p, w = 12, c = 1) => ({ c, w, p: p.map(Math.round) });
const fill = (cx, cy, rx, ry, c = 1) => { const out = []; for (let k = 1; k <= 5; k++) out.push(S(ell(cx, cy, rx * k / 5, ry * k / 5), 22, c)); return out; };
const mirror = (p) => p.map((v, i) => (i % 2 ? v : 512 - v));

const batWing = [210, 245, 150, 175, 70, 140, 82, 250, 105, 212, 128, 278, 152, 230, 176, 296, 212, 292];
const samples = {
  bat: [ // 박쥐 — 날개 끝을 깃털처럼 들쭉날쭉
    ...fill(256, 285, 48, 68), S(ell(256, 195, 34, 32), 14), ...fill(256, 195, 30, 28),
    S(batWing, 12), S(mirror(batWing), 12), S([215, 250, 200, 270, 215, 290], 40), S(mirror([215, 250, 200, 270, 215, 290]), 40),
    S(line([240, 350], [232, 388]), 10), S(line([272, 350], [280, 388]), 10),
  ],
  bird: [ // 새 — 날개를 깃털 끝 여러 개로 (외곽선만)
    ...fill(256, 300, 55, 60), ...fill(256, 215, 32, 30),
    S([212, 270, 160, 200, 60, 130, 95, 175, 45, 185, 100, 215, 50, 245, 110, 255, 70, 295, 130, 290, 110, 330, 205, 315], 12),
    S(mirror([212, 270, 160, 200, 60, 130, 95, 175, 45, 185, 100, 215, 50, 245, 110, 255, 70, 295, 130, 290, 110, 330, 205, 315]), 12),
    S([290, 210, 330, 220, 290, 230], 10), S(line([240, 358], [236, 395]), 10), S(line([272, 358], [276, 395]), 10),
  ],
  cheer: [ // 만세 괴물 — 팔을 위로 (날면 안 됨)
    ...fill(256, 300, 70, 90), ...fill(256, 175, 40, 38),
    S(line([200, 250], [150, 190], [120, 110]), 24), S(line([312, 250], [362, 190], [392, 110]), 24),
    S(line([230, 385], [222, 470]), 24), S(line([282, 385], [290, 470]), 24),
  ],
  rabbit: [ // 귀 큰 괴물 — 날면 안 됨
    ...fill(256, 330, 105, 95), S(ell(222, 150, 20, 85), 14), ...fill(222, 150, 16, 80), S(ell(290, 150, 20, 85), 14), ...fill(290, 150, 16, 80),
    S(line([160, 330], [118, 300]), 22), S(line([352, 330], [394, 300]), 22),
  ],
  giant: [ // 팔 긴 거인
    ...fill(256, 255, 45, 75), ...fill(256, 145, 34, 34),
    S(line([222, 205], [150, 260], [70, 330]), 22), S(line([290, 205], [362, 260], [442, 330]), 22),
    S(line([238, 320], [226, 470]), 26), S(line([274, 320], [286, 470]), 26),
  ],
  spider: [ // 거미 — 다리 8개를 부채꼴로
    ...fill(256, 230, 60, 52), ...fill(256, 160, 28, 24),
    ...[-1, 1].flatMap((sd) => [0, 1, 2, 3].map((i) =>
      S(line([256 + sd * 50, 205 + i * 18], [256 + sd * (100 + i * 38), 150 + i * 30], [256 + sd * (120 + i * 42), 330 + i * 40]), 13))),
  ],
};

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const N = BALANCE.judge.grid, out = {};
for (const [k, strokes] of Object.entries(samples)) {
  const r = judge.judge(strokes, { ink: 999, inkProfile: {} });
  const grid = rasterize(strokes, N);
  out[k] = { strokes, traits: r.traits, stats: r.stats && { fly: r.stats.fly, dash: r.stats.dash, ranged: r.stats.ranged }, ok: r.ok, reason: r.reason, sil: Array.from(silhouette(grid, N)), N };
  console.log(k, JSON.stringify(out[k].traits), JSON.stringify(out[k].stats), r.ok || r.reason);
}
writeFileSync('samples.json', JSON.stringify(out));
