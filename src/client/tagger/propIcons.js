// 술래 미니맵 소품 아이콘 표 (2026-12-05 맵 다듬기 ⑨ — 예전엔 모든 소품이 같은 회색 충돌선이라 무엇인지 몰랐다).
// 새 소품 = 표에 한 줄. 크기는 맵 데이터 충돌 모양(p.solid) 그대로 — 소환 자리 고를 때 실제로 막히는 넓이와 같게.
//   shape  'solid'(기본, 충돌 모양) | 'rect' {hx, hz} (충돌이 조각으로 나뉜 왕좌·계단처럼 그림만 있는 소품)
//   fill·line  안쪽·테 색 · mark  안쪽 무늬: ring 고리 · x 엇갈린 널 · flame 불꽃 점 · dot 가운데 점 · steps 계단 줄 · plus 십자
// HIDDEN = 그리지 않는 것: 충돌만 있는 조각(artpart·thronepart…)과 벽에 박힌 기둥

export const HIDDEN_PROPS = new Set(['artpart', 'thronepart', 'stairpart', 'stairrail', 'cakeberry', 'pilaster']);

const WOOD = { fill: '#b07a4a', line: '#5a3820' };
export const PROP_ICONS = {
  // 궁전
  barrel: { fill: '#5a3a22', line: '#d2a46c', mark: 'ring' },
  crate: { fill: '#4a3220', line: '#c8985e', mark: 'x' },
  candelabra: { fill: '#3a2a14', line: '#e0b050', mark: 'flame' },
  treasure: { fill: '#8a6a1e', line: '#ffe08a', mark: 'dot' },
  statue: { fill: '#6a2a32', line: '#e0a0a4' },
  armor: { fill: '#6a1e22', line: '#e8b850' },
  standard: { fill: '#8a1a2c', line: '#e8b850' },
  throne: { shape: 'rect', hx: 1.4, hz: 1.2, fill: '#6a1828', line: '#ffd27a', mark: 'dot' },
  stairs: { shape: 'rect', hx: 1.3, hz: 2.1, fill: '#4a1a26', line: '#d6aa46', mark: 'steps' },
  // 미로
  skulls: { fill: '#d8cfb0', line: '#4a4232', mark: 'dot' },
  chainpile: { fill: '#4a4a52', line: '#b4b4c0', mark: 'ring' },
  tombstone: { fill: '#8a9288', line: '#262c26', mark: 'plus' },
  coffin: { fill: '#5e4228', line: '#1e140a', mark: 'x' },
  rockpile: { fill: '#70747a', line: '#2c3036', mark: 'dot' },
  signpost: { fill: '#7a5636', line: '#20140a', mark: 'plus' },
  boneflag: { fill: '#8a1a22', line: '#ece0c4' },
  // 미술실
  caketier: { fill: '#f6bccb', line: '#c25670' },
  macaron: { fill: '#f8cada', line: '#b06c80' },
  desk: WOOD, bigtable: WOOD, shelf: WOOD, dryrack: WOOD, canvases: { fill: '#f4ecdc', line: '#8a6a4a' },
  sink: { fill: '#cfe4ee', line: '#5a7482' },
  easel: { fill: '#c88a54', line: '#5a3820', mark: 'x' },
  stool: { fill: '#c88a54', line: '#5a3820', mark: 'dot' },
  bust: { fill: '#f2eee6', line: '#7a6a5a', mark: 'dot' },
  paintbucket: { fill: '#f6f2ff', line: '#d0508a', mark: 'dot' },
};

// 그렸으면(또는 숨겼으면) true. u = 화면 1px 의 월드 길이 — 너무 작은 소품도 최소 크기로 보이게
export function drawPropIcon(g, p, u) {
  if (HIDDEN_PROPS.has(p.kind)) return true;
  const ic = PROP_ICONS[p.kind];
  if (!ic) return false;
  const sh = ic.shape === 'rect' ? { hx: ic.hx, hz: ic.hz } : p.solid;
  if (!sh) return false; // 충돌 모양이 없으면(던전 planProps 통·상자) 예전 그림으로
  const minR = 2.2 * u;
  g.save();
  g.translate(p.x, p.z);
  g.rotate(-(p.ry || 0));
  g.fillStyle = ic.fill;
  g.strokeStyle = ic.line;
  g.lineWidth = 1.3 * u;
  g.beginPath();
  let rx, rz;
  if (sh.r !== undefined) {
    rx = rz = Math.max(sh.r, minR);
    g.arc(0, 0, rx, 0, Math.PI * 2);
  } else {
    rx = Math.max(sh.hx, minR);
    rz = Math.max(sh.hz, minR);
    g.rect(-rx, -rz, rx * 2, rz * 2);
  }
  g.fill();
  g.stroke();
  const k = Math.min(rx, rz);
  g.beginPath();
  switch (ic.mark) {
    case 'ring': g.arc(0, 0, k * 0.55, 0, Math.PI * 2); g.stroke(); break;
    case 'x': g.moveTo(-rx, -rz); g.lineTo(rx, rz); g.moveTo(rx, -rz); g.lineTo(-rx, rz); g.stroke(); break;
    case 'plus': g.moveTo(-k * 0.6, 0); g.lineTo(k * 0.6, 0); g.moveTo(0, -k * 0.6); g.lineTo(0, k * 0.6); g.stroke(); break;
    case 'steps': for (let i = 1; i < 4; i++) { const z = -rz + (rz * 2 * i) / 4; g.moveTo(-rx, z); g.lineTo(rx, z); } g.stroke(); break;
    case 'dot': g.fillStyle = ic.line; g.arc(0, 0, Math.max(k * 0.35, u), 0, Math.PI * 2); g.fill(); break;
    case 'flame': g.fillStyle = '#ffd27a'; g.arc(0, 0, Math.max(k * 0.5, 1.4 * u), 0, Math.PI * 2); g.fill(); break;
  }
  g.restore();
  return true;
}
