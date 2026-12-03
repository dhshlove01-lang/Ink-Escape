import * as THREE from 'three';
import { CELL, WALL_H, VIEW_H, TILE } from '../../shared/map/GameMap.js';
import { texture } from './Images.js';
import { placeModel } from './MapModels.js';
import { ceilingMaterial } from './DungeonKit.js';
import { addFlames } from './FlameSprites.js';

// 둥근 맵(map.bounds)의 바닥·천장·둥근 바깥벽 + 맵 데이터 소품(map.props)을 그린다.
// 충돌은 GameMap 이 같은 데이터로 따로 계산한다 — 여기는 보이는 것만.

const DOOR_GAP = 4.3; // 문 자리에서 둥근 벽을 비우는 반폭(m) — 문틀(EscapeGate)이 이 틈을 덮는다

// 텍스처 복제 + 반복
function tiled(key, rx, ry) {
  const base = texture(key);
  if (!base) return null;
  const t = base.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// 안쪽을 보는 원통 벽 조각 (theta: three 원통과 같은 각 — x = sinθ, z = cosθ)
function innerArc(b, t0, len, tileW, tileH) {
  const segs = Math.max(2, Math.ceil(len * 40));
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const th = t0 + (len * i) / segs;
    const sx = Math.sin(th), sz = Math.cos(th);
    const u = (b.r * len * i) / segs / tileW;
    for (const y of [0, WALL_H]) {
      pos.push(b.x + sx * b.r, y, b.z + sz * b.r);
      nor.push(-sx, 0, -sz);
      uv.push(u, y / tileH);
    }
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); // 안쪽(가운데)에서 보이는 방향
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// 바닥·천장·둥근 벽. 돌려주는 값: 상자로 그릴 벽 칸 (안쪽 벽 + 문 통로 옆벽)
export function buildRoundHall(scene, map, theme, kit, ceilingLayer) {
  const b = map.bounds;
  const tile = theme.tile || { wall: [4.5, 7], floor: 4 };

  // 바닥: 원 + 문 통로 아래
  const R = b.r + 1.5;
  const floorTex = tiled(theme.tex.floor, (R * 2) / tile.floor, (R * 2) / tile.floor);
  // 바닥: 윤기 있는 흑요석 대리석. roughness 를 올려 거울처럼 번지는 하이라이트(보라 띠)를 없했다 (2026-11-28: 0.38 → 0.7)
  const floorMat = floorTex ? new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7, metalness: 0.02 }) : kit.mats.floor;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), floorMat);
  floor.userData.noCast = true; // 바닥은 그림자를 받기만
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(b.x, 0, b.z);
  scene.add(floor);
  for (const d of map.doors) {
    const xs = d.cells.map((c) => c[0]), ys = d.cells.map((c) => c[1]);
    const w = (Math.max(...xs) - Math.min(...xs) + 1) * CELL, h = (Math.max(...ys) - Math.min(...ys) + 1) * CELL;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w + CELL * 2, h + CELL * 2), floorMat);
    f.userData.noCast = true;
    f.rotation.x = -Math.PI / 2;
    f.position.set((Math.min(...xs) * CELL + Math.max(...xs) * CELL + CELL) / 2, -0.005, (Math.min(...ys) * CELL + Math.max(...ys) * CELL + CELL) / 2);
    scene.add(f);
  }
  // 붙은 네모 방(궁전 양옆, 2026-12-02): 방·통로 바닥 + 천장 (같은 대리석·볼트 텍스처, 방 크기에 맞춰 반복)
  const annexRects = (map.annexes || []).flatMap((a) => [a.room, a.passage]);
  for (const r of annexRects) {
    const w = r.x1 - r.x0, h = r.z1 - r.z0;
    const ft = tiled(theme.tex.floor, w / tile.floor, h / tile.floor);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ft ? new THREE.MeshStandardMaterial({ map: ft, roughness: 0.7, metalness: 0.02 }) : floorMat);
    f.userData.noCast = true;
    f.rotation.x = -Math.PI / 2;
    f.position.set((r.x0 + r.x1) / 2, -0.004, (r.z0 + r.z1) / 2);
    scene.add(f);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ceilingMaterial(theme, kit, w, h, 9));
    c.userData.noCast = true;
    c.rotation.x = Math.PI / 2;
    c.position.set((r.x0 + r.x1) / 2, WALL_H - 0.01, (r.z0 + r.z1) / 2);
    c.layers.set(ceilingLayer);
    scene.add(c);
  }

  // 천장 (플레이어 화면에만) — 테마의 고딕 볼트 텍스처를 덮는다
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(R, 64), ceilingMaterial(theme, kit, R * 2, R * 2, 9));
  ceiling.userData.noCast = true;
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(b.x, WALL_H, b.z);
  ceiling.layers.set(ceilingLayer);
  scene.add(ceiling);

  // 둥근 벽: 문 자리(둥근 벽 위의 문)와 네모 방 통로만 비우고 이어 붙인다
  const gap = (x, z, halfW) => {
    const th = Math.atan2(x - b.x, z - b.z);
    const half = Math.asin(Math.min(1, halfW / b.r));
    return [th - half, th + half];
  };
  const gaps = [
    ...map.doors.filter((d) => Math.hypot(d.center.x - b.x, d.center.z - b.z) < b.r + 6).map((d) => gap(d.center.x, d.center.z, DOOR_GAP)),
    ...(map.annexes || []).map(({ passage: p }) => gap((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, Math.min(p.x1 - p.x0, p.z1 - p.z0) / 2)),
  ].sort((p, q) => p[0] - q[0]);
  const wallTex = tiled(theme.tex.wall, 1, 1);
  const wallMat = wallTex ? new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, metalness: 0.05 }) : kit.mats.stone;
  const arcs = [];
  if (!gaps.length) arcs.push([0, Math.PI * 2]);
  gaps.forEach((g, i) => {
    const next = gaps[(i + 1) % gaps.length];
    let end = next[0];
    if (end <= g[1]) end += Math.PI * 2;
    arcs.push([g[1], end - g[1]]);
  });
  for (const [t0, len] of arcs) scene.add(new THREE.Mesh(innerArc(b, t0, len, tile.wall[0], tile.wall[1]), wallMat));
  // 벽 위 테두리 (술래 카메라가 위에서 볼 때 벽 두께) + 바닥 걸레받이
  const rim = new THREE.Mesh(new THREE.RingGeometry(b.r, b.r + 2.2, 96), kit.mats.stoneTop);
  rim.userData.noCast = true;
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(b.x, WALL_H, b.z);
  scene.add(rim);

  // 상자로 그릴 벽 칸: 원 안쪽 벽(왕좌의 방 ㄱ자) + 문 통로 옆벽 + 네모 방 둘레 벽
  const nearDoor = (x, y) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map.tile(x + dx, y + dy) === TILE.DOOR) return true;
    return false;
  };
  const nearAnnex = (x, y) => annexRects.some((r) => (x + 1) * CELL > r.x0 - CELL && x * CELL < r.x1 + CELL && (y + 1) * CELL > r.z0 - CELL && y * CELL < r.z1 + CELL);
  const cells = [], annexCells = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (map.tile(x, y) !== TILE.WALL) continue;
    const inside = Math.hypot((x + 0.5) * CELL - b.x, (y + 0.5) * CELL - b.z) < b.r;
    if (nearAnnex(x, y) && !inside) annexCells.push([x, y]);
    else if (inside || nearDoor(x, y)) cells.push([x, y]);
  }
  if (annexCells.length) buildCutWalls(scene, annexCells, theme, kit, ceilingLayer);
  return { cells, wallMat: wallTex ? new THREE.MeshStandardMaterial({ map: tiled(theme.tex.wall, CELL / tile.wall[0], WALL_H / tile.wall[1]), roughness: 0.8 }) : null };
}

// 네모 방 벽 (2026-12-02 사용자: 술래 탑뷰에서 방 안이 보이게): 아래(0~annexCut)는 모두에게, 위(annexCut~천장)는 1인칭 화면(ceilingLayer)에만.
//  텍스처는 두 토막이 이어지게 위 토막을 아래 높이만큼 밀어 붙인다. 술래 화면에선 아래 토막 윗면에 돌 캡.
function buildCutWalls(scene, cells, theme, kit, ceilingLayer) {
  const tile = theme.tile || { wall: [4.5, 7] };
  const cut = theme.annexCut ?? WALL_H;
  const mat = (h, y0) => {
    const t = tiled(theme.tex.wall, CELL / tile.wall[0], h / tile.wall[1]);
    if (!t) return kit.mats.stone;
    t.offset.y = y0 / tile.wall[1];
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  };
  const m4 = new THREE.Matrix4();
  const inst = (geo, material, y, layer, scale = 1) => {
    const mesh = new THREE.InstancedMesh(geo, material, cells.length);
    cells.forEach(([x, z], i) => mesh.setMatrixAt(i, m4.makeTranslation((x + 0.5) * CELL, y, (z + 0.5) * CELL).scale(new THREE.Vector3(scale, 1.002, scale))));
    if (layer != null) mesh.layers.set(layer);
    scene.add(mesh);
    return mesh;
  };
  const lowGeo = new THREE.BoxGeometry(CELL, cut, CELL), upGeo = new THREE.BoxGeometry(CELL, WALL_H - cut, CELL);
  inst(lowGeo, mat(cut, 0), cut / 2, null);
  inst(upGeo, mat(WALL_H - cut, cut), cut + (WALL_H - cut) / 2, ceilingLayer);
  inst(lowGeo, kit.mats.outline, cut / 2, null, 1.035);
  inst(upGeo, kit.mats.outline, cut + (WALL_H - cut) / 2, ceilingLayer, 1.035);
  inst(new THREE.BoxGeometry(CELL - 0.02, 0.2, CELL - 0.02), kit.mats.stoneTop, cut - 0.09, null); // 윗면 캡 (1인칭에선 위 토막 안에 묻힘)
  inst(new THREE.BoxGeometry(CELL + 0.04, 0.85, CELL + 0.04), kit.mats.stoneDark, 0.42, null); // 걸레받이
  inst(new THREE.BoxGeometry(CELL + 0.12, 0.34, CELL + 0.12), kit.mats.stoneTop, WALL_H, ceilingLayer); // 천장 높이 캡 (다른 벽과 같게)
}

// ── 맵 데이터 소품 ──────────────────────────────────────────────
const lam = (color) => new THREE.MeshLambertMaterial({ color });

// GLB 를 못 받았을 때 대신 그릴 간단한 도형
const FALLBACK = {
  barrel: () => new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12).translate(0, 0.5, 0), lam(0x5a3a26)),
  crate: () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lam(0x6b4a2c)),
  inkbottle: () => new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10).translate(0, 0.25, 0), lam(0x3b2a5a)),
  pad: () => new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.6, 24).translate(0, 0.3, 0), lam(0x4a4650)),
  throne: () => new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 1.8).translate(0, 1.7, 0), lam(0x2a1a22)),
  window: () => new THREE.Mesh(new THREE.PlaneGeometry(3, 5.2).translate(0, 2.6, 0), new THREE.MeshBasicMaterial({ color: 0x6a1830 })),
  chandelier: () => new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.08, 6, 20).rotateX(Math.PI / 2).translate(0, 0.6, 0), lam(0x222026)),
  // 궁전 이야기 소품 (2026-11-30)
  statue: () => new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1).translate(0, 1.3, 0), lam(0x3a2026)),
  candelabra: () => new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.3, 2.0, 8).translate(0, 1.0, 0), lam(0x222026)),
  treasure: () => new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xc89a2a)),
  stairs: () => new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.2, 4.2).translate(0, 0.6, 0), lam(0x2a2228)),
  armor: () => new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.1, 8).translate(0, 1.05, 0), lam(0x5a1a24)),
  sigil: () => new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.1, 32).translate(0, 0.05, 0), lam(0x4a1420)),
  tiles: () => new THREE.Group(), // 바닥 깨진 조각은 못 받으면 안 그림
  standard: () => new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.0, 0.05).translate(0, 1.6, 0), lam(0x6a1830)),
  // 미로 이야기 소품 (2026-11-30)
  skulls: () => new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xd8d0b8)),
  bones: () => new THREE.Group(),
  candles: () => new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8).translate(0, 0.25, 0), lam(0xe8dcc0)),
  coffin: () => new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 2.0).translate(0, 0.45, 0), lam(0x3a2c20)),
  cage: () => new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.6, 10, 1, true).translate(0, 0.8, 0), lam(0x3a3430)),
  signpost: () => new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 6).translate(0, 1.1, 0), lam(0x6b4a2c)),
  chainpile: () => new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.12, 6, 12).rotateX(Math.PI / 2).translate(0, 0.12, 0), lam(0x5a3a2a)),
  tombstone: () => new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.3).translate(0, 0.6, 0), lam(0x6a6a70)),
  rockpile: () => new THREE.Mesh(new THREE.DodecahedronGeometry(0.8).translate(0, 0.5, 0), lam(0x5a5a60)),
  boneflag: () => new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.05).translate(0, 1.6, 0), lam(0x4a5060)),
  bigstatue: () => new THREE.Mesh(new THREE.BoxGeometry(5.6, 10, 4.8).translate(0, 5, 0), lam(0x6a6a70)), // 미로 랜드마크 (12-03)
  statuehead: () => new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10).translate(0, 1.4, 0), lam(0x6a6a70)),
  // 햇살 미술실 소품 (2026-11-30) — 파스텔 임시 도형
  cake: () => new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 4.5, 20).translate(0, 2.25, 0), lam(0xf6b6c4)),
  bust: () => new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8).translate(0, 0.95, 0), lam(0xf4efe6)),
  easel: () => new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.1).translate(0, 1.1, 0), lam(0xd9a46a)),
  desk: () => new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 1.2).translate(0, 0.475, 0), lam(0xe3c28e)),
  bigtable: () => new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.0, 2.0).translate(0, 0.5, 0), lam(0xe3c28e)),
  stool: () => new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.55, 12).translate(0, 0.275, 0), lam(0xf0c27a)),
  paintbucket: () => new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.5, 12).translate(0, 0.25, 0), lam(0x8fc7f0)),
  shelf: () => new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.6).translate(0, 1.2, 0), lam(0xd9b07a)),
  canvases: () => new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 0.8).translate(0, 0.75, 0), lam(0xfaf6ee)),
  artwindow: () => new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.4).translate(0, 1.7, 0), new THREE.MeshBasicMaterial({ color: 0xcfeeff })),
  // ☆ 소품 7개 (2026-12-03)
  artlamp: () => new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xfde2a6)),
  mobile: () => new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.1, 8, 24).translate(0, 1.0, 0), lam(0xe8c99a)),
  dryrack: () => new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.8).translate(0, 1.0, 0), lam(0xe3c28e)),
  sink: () => new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.2).translate(0, 0.7, 0), lam(0xe3c28e)),
  palette: () => new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 16).translate(0, 0.02, 0), lam(0xd9a46a)),
  brushjar: () => new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 12).translate(0, 0.125, 0), lam(0xc9b8f0)),
  crayons: () => new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.15).translate(0, 0.1, 0), lam(0xf6b6c4)),
};
// 미술실 소품은 2026-11-30 "거대 나라"로 3배 (config/models.js) — 못 받았을 때 도형도 같은 배율
const FALLBACK_SCALE = {
  cake: 3, bust: 3, easel: 3, desk: 3, bigtable: 3, stool: 3, paintbucket: 3, shelf: 3, canvases: 3,
  artlamp: 3, mobile: 3, dryrack: 3, sink: 3, palette: 3, brushjar: 3, crayons: 3,
};
// 쌓아 올리는 소품: 모델 하나를 바닥(y)부터 윗면(h)까지 unit 높이쯤으로 쌓는다 (지름 = solid.r × 2)
const STACKED = { macaron: { model: 'art_macaron', unit: 0.5 } };
const MACARON_COLORS = [0xf6b6c8, 0xbfe3c0, 0xc9b8f0, 0xfde2a6, 0xa9d8f2, 0xf7c9a5];

const MODEL_OF = {
  barrel: 'prop_barrel', crate: 'prop_crate', inkbottle: 'prop_inkbottle', pad: 'prop_pad',
  throne: 'palace_throne', window: 'palace_window', chandelier: 'prop_chandelier',
  statue: 'palace_statue', candelabra: 'palace_candelabra', treasure: 'palace_treasure', stairs: 'palace_throne_stairs',
  armor: 'palace_armor', sigil: 'palace_sigil', tiles: 'palace_broken_tiles', standard: 'palace_banner',
  skulls: 'maze_skull_pile', bones: 'maze_bones', coffin: 'maze_coffin', cage: 'maze_cage', signpost: 'maze_signpost',
  chainpile: 'maze_chain_pile', tombstone: 'maze_tombstone', candles: 'maze_candles', rockpile: 'maze_rubble', boneflag: 'maze_banner',
  bigstatue: 'maze_statue', statuehead: 'maze_statue_head', // 미로 랜드마크 (12-03)
  cake: 'art_cake', bust: 'art_bust', easel: 'art_easel', desk: 'art_desk', bigtable: 'art_big_table', stool: 'art_stool',
  paintbucket: 'art_paint_bucket', shelf: 'art_shelf', canvases: 'art_canvas_stack', artwindow: 'art_window',
  artlamp: 'art_lamp', mobile: 'art_mobile', dryrack: 'art_drying_rack', sink: 'art_sink',
  palette: 'art_palette', brushjar: 'art_brush_jar', crayons: 'art_crayon_box',
};
const GLOWING = new Set(['window', 'artwindow']); // 유리가 빛나 보이게 (스테인드글라스·햇살 창)

// 스테인드글라스: 빛이 비쳐 보이게 텍스처를 스스로 빛나게
function glowGlass(m) {
  m.traverse((o) => {
    if (!o.isMesh || o.material.userData.glass) return;
    o.material.emissive = new THREE.Color(0xffffff);
    o.material.emissiveMap = o.material.map;
    o.material.emissiveIntensity = 0.55;
    o.material.userData.glass = true;
    o.material.needsUpdate = true;
  });
}

// 랜드마크 발밑 원판 + 테 (themes.js plaza) — 바닥 바로 위, 그림자·충돌 없음
function plaza(p, c) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(c.r, 48).rotateX(-Math.PI / 2), lam(c.color));
  const rim = new THREE.Mesh(new THREE.RingGeometry(c.r - c.rim, c.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c.rimColor }));
  disc.position.y = 0.02;
  rim.position.y = 0.03;
  g.add(disc, rim);
  g.position.set(p.x, 0, p.z);
  return g;
}

// opts.upperLayer: p.upper 인 소품(1인칭에만 보일 것)을 둘 레이어 (SceneBuilder 의 CEILING_LAYER)
export function buildMapProps(scene, map, theme, { upperLayer = null } = {}) {
  const chandeliers = [];
  const hangChains = [];
  for (const p of map.props) {
    if (p.kind === 'carpet') {
      scene.add(carpet(p, theme));
      continue;
    }
    if (STACKED[p.kind]) {
      scene.add(stack(p, STACKED[p.kind]));
      continue;
    }
    const name = MODEL_OF[p.kind];
    if (!name) continue;
    const fb = FALLBACK[p.kind]?.();
    if (fb && FALLBACK_SCALE[p.kind]) fb.scale.setScalar(FALLBACK_SCALE[p.kind]);
    const upper = p.upper && upperLayer != null ? (m) => m.traverse((o) => o.layers.set(upperLayer)) : null;
    if (upper && fb) upper(fb);
    const glow = GLOWING.has(p.kind) ? glowGlass : null;
    const holder = placeModel(name, { fallback: fb, decorate: glow || upper ? (m) => (glow?.(m), upper?.(m)) : null });
    let y = p.y ?? 0;
    if (p.kind === 'window') y = Math.max(0.8, VIEW_H - 5.2); // 창 위끝이 VIEW_H
    if (p.kind === 'chandelier') {
      y = VIEW_H - 2.8; // 샹들리에 위끝이 VIEW_H, 그 위는 사슬
      chandeliers.push({ x: p.x, z: p.z, y });
    }
    if (p.hang) {
      // 매달린 소품(미로 철창 등, p.hang = 모델 높이): 위끝이 p.top(없으면 VIEW_H), 그 위 천장까지 사슬 (2026-11-30)
      const top = p.top ?? VIEW_H;
      y = top - p.hang;
      hangChains.push({ x: p.x, z: p.z, top, upper: !!upper });
    }
    holder.position.set(p.x, y, p.z);
    holder.rotation.y = p.ry || 0;
    scene.add(holder);
    if (theme.plaza?.[p.kind]) scene.add(plaza(p, theme.plaza[p.kind]));
    addFlames(scene, holder, name); // 불 붙는 소품(샹들리에·촛대·양초): 초마다 작은 불꽃 (config/flames.js)
  }
  // 샹들리에·매달린 소품: 천장까지 사슬. 촛불은 위 addFlames (render/FlameSprites.js — 진짜 빛 없음)
  const chainMat = lam(0x1c1a20);
  const cordMat = theme.hangCord != null ? lam(theme.hangCord) : chainMat; // 밝은 맵은 줄 색을 테마에서 (미술실 나무색 끈)
  for (const c of hangChains) {
    if (WALL_H - c.top < 0.05) continue;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, WALL_H - c.top, 5), cordMat);
    chain.position.set(c.x, (WALL_H + c.top) / 2, c.z);
    if (c.upper) chain.layers.set(upperLayer); // 1인칭에만 보이는 소품은 줄도 1인칭에만
    scene.add(chain);
  }
  for (const c of chandeliers) {
    const top = c.y + 2.7;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, WALL_H - top, 5), chainMat);
    chain.position.set(c.x, (WALL_H + top) / 2, c.z);
    scene.add(chain);
  }
}

// 마카롱 기둥: 바닥(p.y 또는 0)부터 윗면(p.h)까지 마카롱을 쌓는다. 기둥마다 한 색 (p.tint)
function stack(p, { model, unit }) {
  const g = new THREE.Group();
  const y0 = p.y || 0;
  const n = Math.max(1, Math.round((p.h - y0) / unit));
  const step = (p.h - y0) / n;
  const d = p.solid.r * 2;
  const color = MACARON_COLORS[(p.tint || 0) % MACARON_COLORS.length];
  // 코드 모델은 껍질 재질(userData.shell)만 칠한다. GLB(ComfyUI 로 뽑은 흰 마카롱, 2026-12-02)는 표시가 없으니
  // 재질을 복사해 통째로 곱해 칠한다 (흰 그림이라 그 색이 되고, 크림은 살짝 덜 먹게 흰색 쪽으로 섞은 색)
  const tint = (m) => {
    let shell = false;
    m.traverse((o) => { if (o.isMesh && o.material.userData.shell) (shell = true), o.material.color.setHex(color); });
    if (shell) return;
    const c = new THREE.Color(0xffffff).lerp(new THREE.Color(color), 0.85);
    m.traverse((o) => { if (o.isMesh) (o.material = o.material.clone()), o.material.color.copy(c); });
  };
  // GLB 를 못 받으면 기둥 색 원판 (밟는 윗면이 안 보이는 계단이 되지 않게)
  const fbGeo = new THREE.CylinderGeometry(d / 2, d / 2, step * 0.9, 20).translate(0, step * 0.45, 0);
  const fbMat = lam(color);
  for (let i = 0; i < n; i++) {
    const one = placeModel(model, { fit: { x: d, z: d, y: step }, decorate: tint, fallback: new THREE.Mesh(fbGeo, fbMat) });
    one.position.set(p.x, y0 + i * step, p.z);
    one.rotation.y = (p.ry || 0) + i * 0.7;
    g.add(one);
  }
  return g;
}

// 붉은 러너 카펫 (긴 쪽이 z)
function carpet(p, theme) {
  const tile = theme.tile?.carpet || 2.4;
  const tex = tiled(theme.tex.carpet, 1, p.len / tile);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(p.w, p.len),
    tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }) : lam(0x7a1020),
  );
  m.userData.noCast = true; // 카펫도 그림자를 받기만
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = p.ry || 0;
  m.position.set(p.x, 0.015, p.z);
  return m;
}
