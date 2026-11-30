import * as THREE from 'three';

// 창밖 풍경 (2026-11-30 사용자: 미술실 "창문 뒤에는 하늘이랑 들판 그림"). 진짜 바깥은 없다 —
// 창 GLB 의 유리면은 벽 속에 묻혀 있어 창살 사이로 벽이 보이므로, 벽면 바로 앞(창살 뒤)에 풍경 판을 붙인다.
// 풍경은 코드로 그린 파스텔 파노라마 한 장(하늘·해·구름·먼 언덕·가까운 들판·나무·꽃), 창마다 다른 부분을 보여 준다.
// 사용자가 2D 그림을 주면 drawLandscape 대신 이미지 키로 바꾸면 된다 (config/assets.js).
//   view: { kind: 맵 소품 kind, w: 판 너비, y0·y1: 소품 아래끝(p.y) 기준 판의 아래·위(m), back: 소품 자리에서 벽 쪽으로 물리는 거리 }

let landscapeTex = null;
function landscapeTexture() {
  if (landscapeTex) return landscapeTex;
  const W = 1024, H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // 하늘
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#7fc6f2');
  sky.addColorStop(1, '#dcf3ff');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // 해 (오른쪽 위) — 따뜻한 빛무리
  const sun = g.createRadialGradient(W * 0.78, H * 0.16, 0, W * 0.78, H * 0.16, H * 0.34);
  sun.addColorStop(0, 'rgba(255,250,214,1)');
  sun.addColorStop(0.18, 'rgba(255,240,170,0.95)');
  sun.addColorStop(1, 'rgba(255,236,170,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  // 뭉게구름
  const cloud = (cx, cy, r) => {
    for (let i = 0; i < 6; i++) {
      const x = cx + (i - 2.5) * r * 0.62 + (rnd() - 0.5) * r * 0.3;
      const y = cy - Math.sin((i / 5) * Math.PI) * r * 0.45;
      const rr = r * (0.55 + rnd() * 0.3);
      g.fillStyle = '#eaf4fb';
      g.beginPath(); g.arc(x, y + rr * 0.14, rr, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(x, y, rr * 0.94, 0, Math.PI * 2); g.fill();
    }
  };
  [[120, 120, 34], [360, 70, 28], [560, 150, 38], [900, 95, 30], [700, 50, 20], [240, 210, 22]].forEach(([x, y, r]) => cloud(x, y, r));
  // 언덕: 사인 물결 위를 채운다
  const hill = (baseY, amp, freq, phase, top, bottom) => {
    const gr = g.createLinearGradient(0, baseY - amp, 0, H);
    gr.addColorStop(0, top);
    gr.addColorStop(1, bottom);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, baseY - amp * (Math.sin(x * freq + phase) * 0.6 + Math.sin(x * freq * 2.3 + phase * 1.7) * 0.4));
    g.lineTo(W, H);
    g.closePath();
    g.fill();
    return (x) => baseY - amp * (Math.sin(x * freq + phase) * 0.6 + Math.sin(x * freq * 2.3 + phase * 1.7) * 0.4);
  };
  hill(H * 0.6, 26, 0.006, 0.8, '#bfe3b0', '#a9d89a'); // 먼 언덕 (뿌옇게)
  const mid = hill(H * 0.7, 30, 0.008, 2.1, '#9fd786', '#86c96f');
  // 둥근 나무 (중간 언덕 위)
  for (let i = 0; i < 9; i++) {
    const x = 50 + i * 110 + (rnd() - 0.5) * 50, y = mid(x) + 6, r = 16 + rnd() * 12;
    g.fillStyle = '#8a5a3a';
    g.fillRect(x - 3, y - r * 0.4, 6, r * 0.9);
    g.fillStyle = '#5fae58';
    g.beginPath(); g.arc(x, y - r, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7cc66e';
    g.beginPath(); g.arc(x - r * 0.3, y - r * 1.25, r * 0.55, 0, Math.PI * 2); g.fill();
  }
  const near = hill(H * 0.84, 22, 0.005, 4.0, '#8fd27a', '#6fbf5e'); // 가까운 들판
  // 꽃 (가까운 들판)
  const petals = ['#ffd1e3', '#fff3a6', '#ffffff', '#ffc2a8', '#d9c6ff'];
  for (let i = 0; i < 260; i++) {
    const x = rnd() * W, y = near(x) + 8 + rnd() * (H - near(x) - 8);
    g.fillStyle = petals[Math.floor(rnd() * petals.length)];
    g.beginPath(); g.arc(x, y, 2 + rnd() * 2.5, 0, Math.PI * 2); g.fill();
  }
  landscapeTex = new THREE.CanvasTexture(cv);
  landscapeTex.colorSpace = THREE.SRGBColorSpace;
  return landscapeTex;
}

export function buildWindowViews(scene, map, view) {
  const base = landscapeTexture();
  const geo = new THREE.PlaneGeometry(view.w, view.y1 - view.y0);
  let i = 0;
  for (const p of map.props) {
    if (p.kind !== view.kind) continue;
    // 창마다 파노라마의 다른 부분 (가로 절반씩, 고정 순서 — 모두 같은 그림)
    const tex = base.clone();
    tex.repeat.set(0.5, 1);
    tex.offset.set(((i++ * 0.37) % 1) * 0.5, 0);
    tex.needsUpdate = true;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    const nx = Math.sin(p.ry || 0), nz = Math.cos(p.ry || 0); // 소품 앞(+Z) = 방 안쪽
    m.position.set(p.x - nx * view.back, (p.y ?? 0) + (view.y0 + view.y1) / 2, p.z - nz * view.back);
    m.rotation.y = p.ry || 0;
    m.userData.noCast = true;
    m.userData.noInk = true;
    scene.add(m);
  }
}
