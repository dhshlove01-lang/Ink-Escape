import * as THREE from 'three';
import { CELL, TILE } from '../../shared/map/GameMap.js';
import { texture } from './Images.js';
import { roomWallPlaces } from './ArchKit.js';

// 벽에 붙인 큰 그림 (2026-12-02 사용자: 미술실 벽에 아이들 낙서 6장 — 방마다 나눠서, 한 변 5m).
// 테마 wallArt = { keys: [이미지 키…], size, y, spacing, max, tilt, avoid } — 방 벽면을 따라 자리를 고르고
// (그림 폭만큼 뒤가 벽인 곳, 창·문·키 큰 소품에서 떨어진 곳) 그림을 번갈아 붙인다. 충돌 없음(벽 장식).
export function buildWallArt(scene, map, cfg) {
  const tex = cfg.keys.map((k) => texture(k)).filter(Boolean);
  if (!tex.length) return null;
  const half = cfg.size / 2;
  const avoid = map.props.filter((p) => cfg.avoid.includes(p.kind) || p.tall);
  const spots = roomWallPlaces(map, { max: 200, spacing: cfg.spacing, skipDoor: 9, skipTorch: 0 }).filter((s) => {
    // 그림 폭 전체 뒤가 벽인지 (모서리·통로 구멍 위에 걸치지 않게)
    const ux = Math.cos(s.ry), uz = -Math.sin(s.ry); // 벽을 따라가는 방향
    const nx = Math.sin(s.ry), nz = Math.cos(s.ry); // 방 쪽
    for (const d of [-half, -half / 2, 0, half / 2, half]) {
      const wx = s.x + ux * d * 0.95 - nx * 0.6, wz = s.z + uz * d * 0.95 - nz * 0.6;
      if (map.tile(Math.floor(wx / CELL), Math.floor(wz / CELL)) !== TILE.WALL) return false;
    }
    return !avoid.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < half + (p.solid?.hx ?? p.solid?.r ?? 1) + 0.6);
  });
  // 서로 너무 붙지 않게 (같은 벽에 줄줄이 X)
  const picked = [];
  for (const s of spots) {
    if (picked.length >= cfg.max) break;
    if (picked.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < cfg.size * 1.6)) continue;
    picked.push(s);
  }
  const geo = new THREE.PlaneGeometry(cfg.size, cfg.size);
  const mats = tex.map((map_) => new THREE.MeshLambertMaterial({ map: map_, transparent: true, alphaTest: 0.04, polygonOffset: true, polygonOffsetFactor: -2 }));
  const group = new THREE.Group();
  group.userData.noInk = true;
  picked.forEach((s, i) => {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    const nx = Math.sin(s.ry), nz = Math.cos(s.ry);
    m.position.set(s.x + nx * 0.04, cfg.y, s.z + nz * 0.04);
    m.rotation.set(0, s.ry, (((i * 37) % 9) - 4) * (cfg.tilt * Math.PI / 180) / 4); // 살짝 삐뚤게 (±tilt°)
    m.userData.noCast = true;
    group.add(m);
  });
  scene.add(group);
  return group;
}
