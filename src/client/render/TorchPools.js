import * as THREE from 'three';
import { glowTexture } from './DungeonKit.js';
import { quad, geometry, rgbOf } from './WindowLight.js';

// 벽 횃불 밑 은은한 빛 번짐 (2026-12-02 미로 횃불 — 샹들리에 바닥 빛처럼 진짜 조명 없이 가산 합성 판).
// 모든 횃불 판을 한 덩어리(정점 색)로 합쳐 그리기 1번. opts = 테마 torchPool { color, floor: [r, a], wall: [w, h, a] }
export function buildTorchPools(scene, torches, opts) {
  if (!torches.length || !opts) return null;
  const col = rgbOf(opts.color ?? 0xffb060);
  const P = { pos: [], uv: [], col: [], idx: [], n: 0 };
  for (const t of torches) {
    const nx = t.nx || 0, nz = t.nz || 1;
    if (opts.floor) {
      const [r, a] = opts.floor;
      quad(P, t.x + nx * 1.2, 0.03, t.z + nz * 1.2, r, 0, 0, 0, 0, r, [...col, a]);
    }
    if (opts.wall) {
      const [w, h, a] = opts.wall;
      quad(P, t.x + nx * 0.05, 3.7, t.z + nz * 0.05, nz * w, 0, -nx * w, 0, h, 0, [...col, a]);
    }
  }
  const mesh = new THREE.Mesh(
    geometry(P, true),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)'),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  mesh.renderOrder = 2;
  mesh.userData.noInk = true;
  scene.add(mesh);
  return mesh;
}
