import * as THREE from 'three';
import { canvasTex } from './DungeonKit.js';

// 높은 곳 안개 (2026-11-30 사용자: "미로 맵은 윗부분에 안개 낀 것처럼 살짝 뿌옇고 어두운 느낌").
// 맵 전체를 덮는 얇은 반투명 판을 천장 쪽에 여러 겹 둔다. 위로 갈수록 진해서, 아래에서 올려다보면
// 벽 윗부분과 천장이 어둡게 흐려진다. 판마다 안개 무늬가 조금씩 흘러간다.
// 플레이어 카메라만 보는 레이어(천장과 같은 layer)에 둔다 — 술래 탑뷰를 가리지 않게.
// 설정(테마 haze): { color, from, to, layers, opacity: [아래 판, 위 판], drift }

export function buildHeightHaze(scene, map, haze, layer = 0) {
  const group = new THREE.Group();
  group.name = 'heightHaze';
  group.userData.noInk = true;
  group.userData.noCast = true;
  scene.add(group);
  const W = map.worldW, H = map.worldH;
  const tile = 26; // 안개 무늬 한 장 = 26m
  const base = mistTexture();
  base.colorSpace = THREE.NoColorSpace; // 알파로만 쓴다 (sRGB 로 읽으면 옅어진다)
  const n = Math.max(1, haze.layers || 5);
  const [aLow, aHigh] = haze.opacity || [0.08, 0.3];
  const layers = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 1 : i / (n - 1);
    const tex = base.clone();
    tex.needsUpdate = true;
    tex.repeat.set(W / tile, H / tile);
    tex.offset.set(i * 0.37, i * 0.61); // 겹마다 무늬 자리를 달리
    const mat = new THREE.MeshBasicMaterial({
      color: haze.color,
      alphaMap: tex,
      transparent: true,
      opacity: aLow + (aHigh - aLow) * t,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(W / 2, haze.from + (haze.to - haze.from) * t, H / 2);
    plane.renderOrder = 5;
    plane.userData.noCast = true;
    if (layer) plane.layers.set(layer);
    group.add(plane);
    layers.push({ tex, dir: i % 2 ? 1 : -1, speed: (haze.drift ?? 0.006) * (0.6 + t * 0.8) });
  }
  return {
    update(time) {
      for (const l of layers) {
        l.tex.offset.x = (l.dir * time * l.speed) % 1;
        l.tex.offset.y = (time * l.speed * 0.5) % 1;
      }
    },
  };
}

// 끊김 없이 이어지는 흐린 안개 무늬 (흰 = 짙음). 가장자리를 넘어가는 덩어리는 반대편에도 그려 이음새가 없다
function mistTexture() {
  return canvasTex(256, (g, S) => {
    let seed = 7177;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = 'rgb(190,190,190)'; // 바탕도 옅게 덮는다 (구멍 없이 뿌옇게)
    g.fillRect(0, 0, S, S);
    for (let k = 0; k < 70; k++) {
      const x = r() * S, y = r() * S, rad = S * (0.06 + r() * 0.16);
      const v = r() < 0.5 ? 255 : 60; // 짙은 덩어리와 옅은 틈
      const a = 0.18 + r() * 0.22;
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, `rgba(${v},${v},${v},${a})`);
        gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = gr;
        g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
  });
}
