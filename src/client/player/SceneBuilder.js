import * as THREE from 'three';
import { themeFor } from '../../config/themes.js';
import { CELL, WALL_H, TILE } from '../../shared/map/GameMap.js';
import { texture, textureFromUrl } from '../render/Images.js';
import { DECALS } from '../../config/assets.js';
import {
  canvasTex, rand, createDungeonKit, buildProps, buildTorch, litTorches, buildRuneCircle, glowTexture, ceilingMaterial,
} from '../render/DungeonKit.js';
import { EscapeGate, gateFootprint } from '../render/EscapeGate.js';
import { buildRoundHall, buildMapProps } from '../render/PalaceBuilder.js';
import { applyWorldUv } from '../render/worldUv.js';
import { buildPalaceAtmosphere } from '../render/PalaceAtmosphere.js';
import { buildWindowLight } from '../render/WindowLight.js';
import { buildWindowViews } from '../render/WindowView.js';
import { instancedModel, buildRoundArch, buildGridArch } from '../render/ArchKit.js';
import { buildPalaceRing } from '../render/PalaceRing.js';
import { buildLeverGates } from '../render/LeverGates.js';
import { getModelLibrary } from '../render/AnimalModels.js';
import { buildHeightHaze } from '../render/HeightHaze.js';
import { addFlameAt } from '../render/FlameSprites.js';
import { buildTorchPools } from '../render/TorchPools.js';
import { buildWallArt } from '../render/WallArt.js';
import { SHADOW_MIN_SIZE } from '../../config/graphics.js';

// 맵 → 3D 장면. 어두운 낙서 던전 (돌벽 + 분필 낙서 + 횃불 + 소품 + 탈출문).

function doodle(g, r, x, y, s, color) {
  g.strokeStyle = color;
  g.lineWidth = 2 + r() * 2;
  g.lineCap = 'round';
  g.beginPath();
  const kind = Math.floor(r() * 5);
  if (kind === 0) {
    // 소용돌이
    for (let a = 0; a < 14; a += 0.3) g.lineTo(x + Math.cos(a) * a * s * 0.06, y + Math.sin(a) * a * s * 0.06);
  } else if (kind === 1) {
    // 막대 인간
    g.arc(x, y - s * 0.35, s * 0.12, 0, Math.PI * 2);
    g.moveTo(x, y - s * 0.23);
    g.lineTo(x, y + s * 0.15);
    g.lineTo(x - s * 0.15, y + s * 0.4);
    g.moveTo(x, y + s * 0.15);
    g.lineTo(x + s * 0.15, y + s * 0.4);
    g.moveTo(x - s * 0.2, y - s * 0.05);
    g.lineTo(x + s * 0.2, y - s * 0.05);
  } else if (kind === 2) {
    // 뿔 달린 얼굴
    g.arc(x, y, s * 0.22, 0, Math.PI * 2);
    g.moveTo(x - s * 0.15, y - s * 0.15);
    g.lineTo(x - s * 0.25, y - s * 0.4);
    g.lineTo(x - s * 0.05, y - s * 0.2);
    g.moveTo(x + s * 0.15, y - s * 0.15);
    g.lineTo(x + s * 0.25, y - s * 0.4);
    g.lineTo(x + s * 0.05, y - s * 0.2);
    g.moveTo(x - s * 0.12, y + s * 0.08);
    for (let i = 0; i <= 6; i++) g.lineTo(x - s * 0.12 + i * s * 0.04, y + s * (i % 2 ? 0.14 : 0.06));
  } else if (kind === 3) {
    // 엑스 표시
    g.moveTo(x - s * 0.2, y - s * 0.2);
    g.lineTo(x + s * 0.2, y + s * 0.2);
    g.moveTo(x + s * 0.2, y - s * 0.2);
    g.lineTo(x - s * 0.2, y + s * 0.2);
  } else {
    // 지그재그
    g.moveTo(x - s * 0.3, y);
    for (let i = 0; i < 7; i++) g.lineTo(x - s * 0.3 + i * s * 0.1, y + (i % 2 ? -1 : 1) * s * 0.1);
  }
  g.stroke();
}

export function makeTextures() {
  const wall = canvasTex(256, (g, S) => {
    const r = rand(7);
    g.fillStyle = '#3a3742';
    g.fillRect(0, 0, S, S);
    const bh = 32;
    for (let row = 0; row < S / bh; row++) {
      const off = row % 2 ? 32 : 0;
      for (let col = -1; col < S / 64 + 1; col++) {
        const x = col * 64 + off, y = row * bh;
        const v = 62 + Math.floor(r() * 22);
        g.fillStyle = `rgb(${v},${v - 2},${v + 6})`;
        g.fillRect(x + 2, y + 2, 60, bh - 4);
      }
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.25})`;
      g.fillRect(r() * S, r() * S, 2, 2);
    }
    for (let i = 0; i < 5; i++) doodle(g, r, 30 + r() * (S - 60), 30 + r() * (S - 60), 50 + r() * 50, r() < 0.3 ? 'rgba(200,40,50,0.55)' : 'rgba(230,225,215,0.35)');
  }, [1, WALL_H / CELL]);

  const floor = canvasTex(256, (g, S) => {
    const r = rand(11);
    g.fillStyle = '#2a2730';
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = 48 + Math.floor(r() * 14);
        g.fillStyle = `rgb(${v},${v - 1},${v + 3})`;
        g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      let x = r() * S, y = r() * S;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50));
      g.stroke();
    }
    if (r() < 0.9) doodle(g, r, S * 0.7, S * 0.3, 70, 'rgba(190,35,45,0.35)');
  }, [1, 1]);

  return { wall, floor };
}

export function flameTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 40, 2, 32, 36, 30);
  grad.addColorStop(0, 'rgba(255,245,200,1)');
  grad.addColorStop(0.35, 'rgba(255,160,50,0.9)');
  grad.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const CEILING_LAYER = 1;

export function buildScene(map) {
  const theme = themeFor(map.id); // 맵 겉모습 (config/themes.js — 로비 배경도 같은 테마)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.background);
  scene.fog = new THREE.Fog(theme.fog.color, theme.fog.near, theme.fog.far);

  // 사용자가 뽑은 텍스처가 있으면 그것, 없으면 코드로 그린 텍스처
  const tex = makeTextures();
  const wallTex = texture(theme.tex.wall, { repeat: [1, WALL_H / CELL] }) || tex.wall;
  const pillarTex = texture(theme.tex.pillar, { repeat: [1, WALL_H / CELL] });
  const floorTile = theme.floorTile || 3; // 바닥 텍스처 한 장의 실제 크기(m)
  const floorTex = texture(theme.tex.floor, { repeat: [map.worldW / floorTile, map.worldH / floorTile] }) || tex.floor;
  const kit = createDungeonKit({ wallTex, floorTex, pillarTex });
  // 테마가 키트 재질 색을 바꾸면 (밝은 맵: 걸레받이·외곽선을 어두운 남색 대신 나무색·진갈색으로)
  for (const [k, c] of Object.entries(theme.kitColors || {})) kit.mats[k]?.color.set(c);

  // 조명 (2026-11-28 art_direction_dark_palace.md 1단계): 진짜 조명은 반구광·키(그림자)·림 3개까지만.
  // 횃불·샹들리에·문·창은 진짜 빛 대신 가짜 빛 웅덩이로 (PalaceAtmosphere) — 픽셀마다 조명 수만큼 계산하므로
  const center = map.bounds ? { x: map.bounds.x, z: map.bounds.z } : { x: map.worldW / 2, z: map.worldH / 2 };
  scene.add(new THREE.HemisphereLight(theme.hemi.sky, theme.hemi.ground, theme.hemi.intensity));
  const key = new THREE.DirectionalLight(theme.key?.color ?? 0xffe2c4, theme.key?.intensity ?? 1.3);
  key.position.set(center.x + 26, 46, center.z + 18); // 높은 창으로 드는 빛
  key.target.position.set(center.x, 0, center.z);
  if (theme.key?.shadow !== false) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const s = map.bounds ? map.bounds.r + 12 : Math.max(map.worldW, map.worldH) * 0.7;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 140 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.045;
    key.shadow.radius = 3; // PCFSoft — 반음영이 퍼진다
  }
  scene.add(key, key.target);
  // 은은한 림(반대편 낮은 곳에서 차가운 빛) — 어두운 배경에서 캐릭터·소품 윤곽이 살아난다
  if (theme.rim) {
    const rim = new THREE.DirectionalLight(theme.rim.color, theme.rim.intensity);
    rim.position.set(center.x - 24, 26, center.z - 38);
    rim.target.position.set(center.x, 0, center.z);
    scene.add(rim, rim.target);
  }

  // 둥근 맵(궁전): 바닥·천장·둥근 벽은 PalaceBuilder, 안쪽 벽만 아래 상자로
  const round = map.bounds ? buildRoundHall(scene, map, theme, kit, CEILING_LAYER) : null;

  // 바닥
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(map.worldW, map.worldH), kit.mats.floor);
  floor.userData.noCast = true; // 바닥은 그림자를 받기만
  floor.visible = !round;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(map.worldW / 2, 0, map.worldH / 2);
  scene.add(floor);

  // 천장: 플레이어 화면에만 (레이어 1). 술래 구석 카메라는 벽 위에서 내려다보므로 레이어 0 만 본다.
  // 테마에 고딕 볼트 심리스 텍스처가 있으면 덮는다 (SceneBuilder/궁전 둥근 천장 둘 다 DungeonKit.ceilingMaterial).
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(map.worldW, map.worldH), ceilingMaterial(theme, kit, map.worldW, map.worldH, 10));
  ceiling.userData.noCast = true;
  ceiling.rotation.x = Math.PI / 2; // 아래를 바라봄
  ceiling.position.set(map.worldW / 2, WALL_H, map.worldH / 2);
  ceiling.layers.set(CEILING_LAYER);
  ceiling.visible = !round;
  scene.add(ceiling);

  // 벽 (바닥과 닿은 벽만)
  const wallCells = [];
  const innerCells = []; // 바닥과 안 닿는 벽 칸 — 옆면은 안 보이니 윗면만 (2026-12-02 사용자: 탑뷰에서 벽 덩어리 안이 바닥처럼 비어 보임)
  const pillarCells = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const t = map.tile(x, y);
      if (t === TILE.PILLAR) pillarCells.push([x, y]);
      if (t !== TILE.WALL) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) {
        const n = map.tile(x + dx, y + dy);
        if (n === TILE.FLOOR || n === TILE.PILLAR) near = true;
      }
      if (near && !round) wallCells.push([x, y]);
      else if (!round) innerCells.push([x, y]);
    }
  }
  if (round) wallCells.push(...round.cells);
  const wallMat = round?.wallMat || kit.mats.stone;
  if (!round && theme.wallWorldTile) applyWorldUv(wallMat, theme.wallWorldTile); // 벽돌 크기 = 테마 값(m), 칸 경계에서도 이어짐
  // 벽 칸 → 그릴 사각형. 탈출문 문틀(GLB)이 차지하는 자리와 겹치는 벽은 그만큼 깎아 얇게 (2026-12-02 사용자: 미로 탈출문이 옆 벽에 파묻힘).
  // 충돌은 그대로 칸 단위 — 깎인 자리는 문틀이 채운다.
  const frames = !round && theme.models?.door?.frame ? map.doors.map(gateFootprint) : [];
  const rectOf = ([x, y]) => {
    let r = { x0: x * CELL, x1: (x + 1) * CELL, z0: y * CELL, z1: (y + 1) * CELL };
    for (const f of frames) {
      if (f.x0 >= r.x1 - 0.01 || f.x1 <= r.x0 + 0.01 || f.z0 >= r.z1 - 0.01 || f.z1 <= r.z0 + 0.01) continue;
      // 문틀 밖으로 남는 네 조각 중 가장 큰 것만 남긴다 (없으면 칸을 통째로 뺀다)
      const parts = [
        { ...r, x1: Math.min(r.x1, f.x0) }, { ...r, x0: Math.max(r.x0, f.x1) },
        { ...r, z1: Math.min(r.z1, f.z0) }, { ...r, z0: Math.max(r.z0, f.z1) },
      ].filter((p) => p.x1 - p.x0 > 0.05 && p.z1 - p.z0 > 0.05);
      if (!parts.length) return null;
      r = parts.reduce((a, b) => ((b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a));
    }
    return r;
  };
  const wallRects = wallCells.map(rectOf).filter(Boolean);
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const place = (mesh, rects, y, grow = 1) => rects.forEach((r, i) => {
    _p.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
    _s.set(((r.x1 - r.x0) / CELL) * grow, 1, ((r.z1 - r.z0) / CELL) * grow);
    mesh.setMatrixAt(i, new THREE.Matrix4().compose(_p, _q, _s));
  });
  const box = new THREE.BoxGeometry(CELL, WALL_H, CELL);
  const walls = new THREE.InstancedMesh(box, wallMat, wallRects.length);
  const m4 = new THREE.Matrix4();
  place(walls, wallRects, WALL_H / 2);
  scene.add(walls);

  // 벽 윗면 캡 (탑뷰·구석 카메라에서 두께가 읽히게) + 걸레받이 + 굵은 검은 외곽선
  const capRects = [...wallRects, ...innerCells.map(rectOf).filter(Boolean)];
  const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL + 0.12, 0.34, CELL + 0.12), kit.mats.stoneTop, capRects.length);
  place(cap, capRects, WALL_H);
  scene.add(cap);
  const skirt = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL + 0.04, 0.85, CELL + 0.04), kit.mats.stoneDark, wallRects.length);
  place(skirt, wallRects, 0.42);
  scene.add(skirt);
  const outline = new THREE.InstancedMesh(box, kit.mats.outline, wallRects.length);
  wallRects.forEach((r, i) => {
    _p.set((r.x0 + r.x1) / 2, WALL_H / 2, (r.z0 + r.z1) / 2);
    _s.set(((r.x1 - r.x0) / CELL) * 1.035 + (0.035 * CELL - 0.035 * (r.x1 - r.x0)) / CELL, 1.005, ((r.z1 - r.z0) / CELL) * 1.035 + (0.035 * CELL - 0.035 * (r.z1 - r.z0)) / CELL);
    outline.setMatrixAt(i, new THREE.Matrix4().compose(_p, _q, _s));
  });
  scene.add(outline);
  const sc = new THREE.Vector3(1.035, 1.005, 1.035);
  const om = new THREE.Matrix4();

  // 기둥: 테마가 GLB 기둥을 주면 그것(천장까지, InstancedMesh 1회), 아니면 돌 상자 기둥
  const pillarGeo = new THREE.BoxGeometry(CELL * 0.84, WALL_H, CELL * 0.84);
  const pillars = new THREE.InstancedMesh(pillarGeo, kit.mats.pillar, Math.max(1, pillarCells.length));
  const pillarCap = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 1.02, 0.5, CELL * 1.02), kit.mats.trim, Math.max(1, pillarCells.length));
  const pillarBase = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.98, 0.6, CELL * 0.98), kit.mats.trim, Math.max(1, pillarCells.length));
  const pillarOutline = new THREE.InstancedMesh(pillarGeo, kit.mats.outline, Math.max(1, pillarCells.length));
  pillarCells.forEach(([x, y], i) => {
    const px = (x + 0.5) * CELL, pz = (y + 0.5) * CELL;
    pillars.setMatrixAt(i, m4.makeTranslation(px, WALL_H / 2, pz));
    pillarCap.setMatrixAt(i, m4.makeTranslation(px, WALL_H - 0.2, pz));
    pillarBase.setMatrixAt(i, m4.makeTranslation(px, 0.3, pz));
    om.makeTranslation(px, WALL_H / 2, pz).scale(sc);
    pillarOutline.setMatrixAt(i, om);
  });
  pillars.userData.shotSurface = pillarCap.userData.shotSurface = pillarBase.userData.shotSurface = true; // 총알 자국을 이 겉면에 (Effects.snapToSurface)
  scene.add(pillars, pillarCap, pillarBase, pillarOutline);
  if (theme.models?.pillar && pillarCells.length) {
    // GLB 기둥은 모델이 도착하면 그 자리에서 돌 기둥을 가린다 (늘어난 기둥 길이만큼 x·z 도 맞춘다)
    const box = [pillars, pillarCap, pillarBase, pillarOutline];
    // 받는 동안 돌 상자 기둥이 잠깐 보이지 않게 (2026-11-30 사용자) — 못 받았을 때만 다시 보인다
    box.forEach((m) => (m.visible = false));
    getModelLibrary()?.onFail(theme.models.pillar, () => box.forEach((m) => (m.visible = true)));
    const g = instancedModel(theme.models.pillar, pillarCells.map(([x, y]) => ({ x: (x + 0.5) * CELL, z: (y + 0.5) * CELL })), {
      fit: { x: CELL * 0.95, y: WALL_H },
      cast: true,
      onReady: () => box.forEach((m) => (m.visible = false)),
    });
    g.userData.shotSurface = true;
    scene.add(g);
  }

  // 중앙 홀 바닥의 큰 빨간 크레용 원
  const hall = map.roomCenters[Math.floor(map.roomCenters.length / 2)];
  if (hall && theme.rune !== false) {
    const rune = buildRuneCircle(scene, hall.x, hall.z, Math.min(5.4, CELL * 2.6));
    rune.material.opacity = 0.36;
  }

  // 소품: 맵 데이터에 있으면 그것(궁전 — 충돌도 같은 데이터), 없으면 던전 소품 (통·상자·잔돌·배너·벽사슬)
  if (map.props.length) buildMapProps(scene, map, theme, { upperLayer: CEILING_LAYER });
  else buildProps(scene, kit, map);
  // 창밖 풍경·창 햇살 (테마가 주면 — 미술실). 궁전 창 빛은 PalaceAtmosphere 가 같은 WindowLight 로 그린다
  if (theme.windowView) buildWindowViews(scene, map, theme.windowView);
  const windowLight = !map.bounds && theme.windowLight ? buildWindowLight(scene, map, theme.windowLight) : null;

  // 탈출 문 (아치·철창·X사슬·자물쇠·열림 연출)
  const gates = map.doors.map((door) => {
    const gate = new EscapeGate({ door, kit, models: theme.models?.door });
    scene.add(gate.group);
    return gate;
  });
  // 문 위로 솟는 빛기둥 (멀리서 위치가 보이게). 천장 위로는 가리므로 문 안쪽까지만.
  const beams = map.doors.map((d) => {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.1, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    beam.position.set(d.center.x, 7, d.center.z);
    scene.add(beam);
    return beam;
  });
  // 횃불: 벽에 붙은 받침 + 불꽃 + 빛무리 (진짜 빛 없음)
  const flameTex = flameTexture();
  const glowTex = glowTexture();
  // 테마가 torches:false 면 벽 횃불을 그리지 않는다 (맵 데이터 map.torches 는 그대로 — 소품 배치·미니맵이 쓴다)
  // 'lit' (미로, 2026-12-02) = 불 켜진 자리만 + 샹들리에 방식 작은 불꽃(addFlameAt) + 벽·바닥 빛 번짐(TorchPools)
  const shown = litTorches(map, theme);
  const torches = [];
  shown.forEach((t, i) => {
    const tor = buildTorch(kit, { flame: flameTex, glow: glowTex }, t, i, theme.models?.torch);
    scene.add(tor.group);
    if (!theme.torchFlame) return void torches.push(tor);
    tor.group.updateMatrixWorld(true);
    const at = tor.flame.getWorldPosition(new THREE.Vector3());
    tor.group.remove(tor.flame, tor.glow);
    addFlameAt(scene, at, theme.torchFlame, i * 1.7);
  });
  if (theme.torchPool) buildTorchPools(scene, shown, theme.torchPool);

  if (theme.decals) addDecals(scene, map);
  if (theme.wallArt) buildWallArt(scene, map, theme.wallArt); // 미술실 벽 그림 (2026-12-02)

  // 건축 모듈: 벽 몰딩 패널·벽-천장 아치 리브·천장 서까래 (전부 InstancedMesh, 천장 것은 레이어 1)
  if (map.bounds) buildRoundArch(scene, map, theme, CEILING_LAYER);
  if (map.bounds) buildPalaceRing(scene, map, theme, CEILING_LAYER); // 벽 기둥·하늘 창·처마 띠 (2026-12-03)
  else buildGridArch(scene, map, theme, CEILING_LAYER);

  const leverGates = buildLeverGates(scene, map, theme.leverGate, wallMat); // 레버 문 (2026-12-03 미로)

  // 공기·빛 (마왕 궁전): 따뜻한 빛 웅덩이·스테인드글라스 빛줄기·붉은 불티·바닥 안개
  const atmosphere = map.bounds ? buildPalaceAtmosphere(scene, map, theme) : null;
  // 높은 곳 안개 (테마 haze — 미로): 벽 윗부분·천장이 뿌옇고 어둡게. 플레이어만 본다
  const highHaze = theme.haze ? buildHeightHaze(scene, map, theme.haze, CEILING_LAYER) : null;
  // 그림자: 불투명한 것만 (반투명·가산 효과는 그림자를 만들지 않는다). 바닥·천장·카펫은 받기만
  applyShadows(scene);

  let revealed = -1;
  let last = -1;
  return {
    scene,
    update(time) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, time - last));
      last = time;
      atmosphere?.update(time);
      highHaze?.update(time);
      windowLight?.update(time);
      for (const t of torches) {
        t.f = 0.85 + Math.sin(time * 9 + t.phase) * 0.08 + Math.sin(time * 23 + t.phase * 2) * 0.05;
        t.flame.scale.set(t.size.fw * t.f, t.size.fh * t.f, 1);
        if (t.glow) {
          t.glow.material.opacity = (0.16 + 0.1 * t.f) * (theme.torchGlow?.opacity ?? 1);
          t.glow.scale.setScalar(t.size.glow * (0.9 + t.f * 0.2) * (theme.torchGlow?.scale ?? 1));
        }
      }
      for (const g of gates) g.update(dt, time);
      leverGates?.update(dt);
    },
    revealDoor(i) {
      revealed = i;
      gates[i]?.reveal();
      if (beams[i]) beams[i].material.opacity = 0.13;
    },
    openDoor(i, instant = false) {
      if (revealed < 0) revealed = i;
      gates[i]?.open(instant);
      if (beams[i]) {
        beams[i].material.color.set(0x9dffc0);
        beams[i].material.opacity = 0.13;
      }
      if (gates[i] && instant) {
        // 이미 열린 뒤 만들어진 화면: 바로 열린 상태로
        gates[i].update(0, 0);
      }
    },
    doors: gates,
  };
}

// 벽(방 안쪽 면)과 바닥에 분필·빨간 낙서를 흩뿌린다. 같은 맵이면 모두에게 같은 자리 (고정 시드).
// 그림자 깃발: 불투명한 메시는 빛을 받고(받기), 바닥·천장처럼 noCast 로 표시한 것(메시나 재질)과
// 작은 조각(가장 긴 변 < SHADOW_MIN_SIZE)은 안 던진다 — 그림자 지도에 그릴 양을 줄인다 (2026-11-30)
function applyShadows(scene) {
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (!ms.length || ms.some((m) => !m || m.transparent || m.blending === THREE.AdditiveBlending || m.depthWrite === false)) return;
    o.receiveShadow = true;
    o.castShadow = !o.userData.noCast && !ms.some((m) => m.userData.noCast) && pieceSize(o) >= SHADOW_MIN_SIZE;
  });
}

// 메시 한 개(인스턴스면 가장 큰 인스턴스 하나)의 월드 기준 가장 긴 변 (m). 자식은 세지 않는다.
const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _im = new THREE.Matrix4();
function pieceSize(o) {
  const g = o.geometry;
  if (!g) return Infinity;
  if (!g.boundingBox) g.computeBoundingBox();
  if (!o.isInstancedMesh) return maxSide(_box.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
  let best = 0;
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, _im);
    best = Math.max(best, maxSide(_box.copy(g.boundingBox).applyMatrix4(_im.premultiply(o.matrixWorld))));
  }
  return best;
}
const maxSide = (b) => (b.isEmpty() ? 0 : Math.max(...b.getSize(_size).toArray()));

function addDecals(scene, map) {
  if (!map.rooms?.length) return;
  const r = rand(23);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const jobs = [];
  for (const room of map.rooms) {
    // 네 벽: [면 위치, 방향] — 면 바로 바깥 칸이 벽일 때만 붙인다 (통로 구멍엔 안 붙임)
    const faces = [
      { axis: 'z', at: room.z0, out: -1, from: room.x0, to: room.x1, rotY: 0 },
      { axis: 'z', at: room.z1, out: 1, from: room.x0, to: room.x1, rotY: Math.PI },
      { axis: 'x', at: room.x0, out: -1, from: room.z0, to: room.z1, rotY: Math.PI / 2 },
      { axis: 'x', at: room.x1, out: 1, from: room.z0, to: room.z1, rotY: -Math.PI / 2 },
    ];
    for (const f of faces) {
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const chalk = r() < 0.65;
        const size = chalk ? 1.1 + r() * 0.9 : 0.9 + r() * 0.7;
        const half = size / 2 + 0.3; // 낙서 반폭 + 여유 (기울기 포함)
        const t = f.from + half + r() * Math.max(0, f.to - f.from - half * 2);
        // 낙서 폭 전체 뒤가 "진짜 벽"이어야 붙인다: 통로 구멍·모서리 밖·탈출 문(닫혀 있어도 벽 아님) 제외
        let ok = true;
        for (let u = t - half; u <= t + half + 1e-6 && ok; u += 0.25) {
          const wx = f.axis === 'z' ? u : f.at + f.out * 0.5;
          const wz = f.axis === 'z' ? f.at + f.out * 0.5 : u;
          ok = map.tile(Math.floor(wx / CELL), Math.floor(wz / CELL)) === TILE.WALL;
        }
        if (!ok) continue;
        const px = f.axis === 'z' ? t : f.at - f.out * 0.05;
        const pz = f.axis === 'z' ? f.at - f.out * 0.05 : t;
        jobs.push({ url: pick(chalk ? DECALS.chalk : DECALS.red), size, pos: [px, 1.4 + r() * 3, pz], rot: [0, f.rotY, (r() - 0.5) * 0.5] });
      }
    }
    // 바닥 빨간 낙서
    for (let i = 0; i < 2; i++) {
      const x = room.x0 + 2 + r() * (room.x1 - room.x0 - 4);
      const z = room.z0 + 2 + r() * (room.z1 - room.z0 - 4);
      const fs = 1.2 + r() * 1.2;
      const h = fs * 0.75; // 회전해도 들어가게 대각선 반쯤
      if (![[-h, -h], [h, -h], [-h, h], [h, h], [0, 0]].every(([dx, dz]) => map.isFloor(x + dx, z + dz))) continue;
      jobs.push({ url: pick(DECALS.red), size: fs, pos: [x, 0.02, z], rot: [-Math.PI / 2, 0, r() * Math.PI * 2], floor: true });
    }
  }
  const geo = new THREE.PlaneGeometry(1, 1);
  for (const j of jobs) {
    textureFromUrl(j.url).then((tex) => {
      if (!tex) return;
      const aspect = tex.image.width / tex.image.height;
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, opacity: j.floor ? 0.8 : 0.92 }),
      );
      m.scale.set(j.size * Math.min(1, aspect), j.size / Math.max(1, aspect), 1);
      m.position.set(...j.pos);
      m.rotation.set(...j.rot, j.floor ? 'XYZ' : 'YXZ');
      m.renderOrder = 1;
      scene.add(m);
    });
  }
}
