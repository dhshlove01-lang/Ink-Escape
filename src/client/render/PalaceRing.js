import * as THREE from 'three';
import { WALL_H } from '../../shared/map/GameMap.js';
import { instancedModel } from './ArchKit.js';
import { getModelLibrary } from './AnimalModels.js';
import { url } from './Images.js';

// 둥근 궁전 벽 꾸미기 (2026-12-03 사용자 궁전 아트 4단계 "A 창밖 원경 + B 벽 형태"). 설정은 themes.js palace.ring
//  · 벽 기둥(pilaster): maps.js 가 창 양옆에 놓은 'pilaster' 소품 자리에 기둥 모델 (부딪힘은 맵 데이터, 여기는 그림만)
//  · 하늘 창(skyWindows): 리브 사이 높은 곳(스테인드글라스 위)에 뚫린 아치 창 — 안에 창밖 하늘 파노라마.
//    파노라마는 "굴절 매핑"으로 보는 방향마다 다른 곳이 보여(창이 아니라 진짜 먼 하늘처럼) 움직이면 원경이 따라 바뀐다.
//    그림(themes sky.tex, 2:1 파노라마)이 없으면 코드로 그린 붉은 하늘 + 첨탑 실루엣.
//  · 코니스(cornice): 벽 맨 위(천장과 만나는 곳)를 두르는 돌 장식 띠 — 코드 모양(회전체)
//  하늘 창·코니스는 천장 레이어(술래 탑뷰에선 안 보임 — 리브와 같음).

export function buildPalaceRing(scene, map, theme, ceilingLayer) {
  const ring = theme.ring;
  const b = map.bounds;
  if (!ring || !b) return;
  if (ring.pilaster) buildPilasters(scene, map, ring.pilaster);
  if (ring.sky) buildSkyWindows(scene, map, ring.sky, ceilingLayer);
  if (ring.cornice) buildCornice(scene, b, ring.cornice, ceilingLayer);
}

function buildPilasters(scene, map, cfg) {
  const places = map.props.filter((p) => p.kind === 'pilaster').map((p) => ({ x: p.x, z: p.z, ry: p.ry }));
  if (!places.length) return;
  const lib = getModelLibrary();
  const name = cfg.models.find((n) => lib?.defs?.[n]); // 전용 모델이 오면 그것, 아니면 홀 기둥 모델
  if (name) scene.add(instancedModel(name, places, { fit: { x: cfg.width, y: cfg.height }, cast: true }));
}

// 끝이 뾰족한 아치 (가운데 아래 0,0 · 폭 w · 높이 h), inset 만큼 안쪽으로 줄인 모양
function archShape(w, h, inset = 0) {
  const hw = w / 2 - inset, sh = h - w / 2 - inset; // 옆선 높이
  const s = new THREE.Shape();
  s.moveTo(-hw, inset);
  s.lineTo(hw, inset);
  s.lineTo(hw, sh);
  s.quadraticCurveTo(hw, sh + hw * 0.9, 0, h - inset);
  s.quadraticCurveTo(-hw, sh + hw * 0.9, -hw, sh);
  s.lineTo(-hw, inset);
  return s;
}

// 그림이 없을 때 쓰는 파노라마 (2:1): 위는 검붉은 밤, 지평선 쪽은 핏빛 노을, 그 아래 먼 첨탑 실루엣.
// 창이 높아(8~13m) 늘 올려다보므로 "지평선"을 그림 위쪽 cfg.horizon(비율)에 둔다 — 올려다본 각도 25~40° 쯤에 첨탑이 걸리게
function fallbackSky(cfg) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  for (const [t, col] of cfg.fallbackGradient) grad.addColorStop(t, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = cfg.fallbackSilhouette;
  for (let i = 0; i < 90; i++) {
    const hz = cfg.horizon * 512;
    const x = rnd() * 1024, w = 5 + rnd() * 18, top = hz - rnd() * 40 - (i % 6 === 0 ? 35 : 0);
    g.fillRect(x, top, w, 512 - top);
    g.beginPath(); // 뾰족 지붕
    g.moveTo(x - 2, top);
    g.lineTo(x + w / 2, top - w * (1.2 + rnd()));
    g.lineTo(x + w + 2, top);
    g.fill();
  }
  g.fillRect(0, cfg.horizon * 512 + 14, 1024, 512);
  return new THREE.CanvasTexture(c);
}

function skyTexture(cfg) {
  const u = cfg.tex && url(cfg.tex);
  const tex = u ? new THREE.TextureLoader().load(u) : fallbackSky(cfg);
  tex.mapping = THREE.EquirectangularRefractionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSkyWindows(scene, map, cfg, layer) {
  const b = map.bounds;
  const away = (x, z, list, d) => list.every((q) => Math.hypot(x - q.x, z - q.z) > d);
  const doors = map.doors.map((d) => d.center);
  const passages = (map.annexes || []).map(({ passage: q }) => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }));
  const skyMat = new THREE.MeshBasicMaterial({ envMap: skyTexture(cfg), refractionRatio: 0.98, fog: false, color: cfg.tint });
  const frameMat = new THREE.MeshStandardMaterial({ color: cfg.frameColor, roughness: 0.75, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: cfg.trimColor, roughness: 0.4, metalness: 0.7, emissive: cfg.trimColor, emissiveIntensity: 0.15 });
  const { w, y0, y1 } = cfg;
  const h = y1 - y0;
  const glass = new THREE.ShapeGeometry(archShape(w, h), 24);
  const outer = archShape(w + cfg.frame * 2, h + cfg.frame, -0);
  outer.holes.push(new THREE.Path(archShape(w, h).getPoints(24).map((p) => new THREE.Vector2(p.x, p.y + 0))));
  const frameGeo = new THREE.ExtrudeGeometry(outer, { depth: cfg.depth, bevelEnabled: false, curveSegments: 24 });
  const sill = new THREE.BoxGeometry(w + cfg.frame * 2 + 0.3, 0.22, cfg.depth + 0.25);
  const group = new THREE.Group();
  for (let i = 0; i < cfg.count; i++) {
    const th = ((i + cfg.phase) / cfg.count) * Math.PI * 2;
    const x = b.x + Math.sin(th) * b.r, z = b.z - Math.cos(th) * b.r;
    if (!away(x, z, doors, cfg.skipDoor) || !away(x, z, passages, cfg.skipDoor)) continue;
    const win = new THREE.Group();
    const g = new THREE.Mesh(glass, skyMat);
    g.position.z = 0.02;
    const f = new THREE.Mesh(frameGeo, frameMat);
    const sl = new THREE.Mesh(sill, trimMat);
    sl.position.set(0, -0.06, cfg.depth / 2);
    win.add(g, f, sl);
    // 벽 안쪽 면(반지름 r)에 붙여 홀 가운데를 보게
    win.position.set(b.x + Math.sin(th) * (b.r - 0.06), y0, b.z - Math.cos(th) * (b.r - 0.06));
    win.rotation.y = -th; // 앞(+z)이 홀 가운데 쪽
    win.traverse((o) => o.layers.set(layer));
    group.add(win);
  }
  scene.add(group);
}

function buildCornice(scene, b, cfg, layer) {
  // 단면(벽에서 안쪽으로 튀어나온 정도 d, 높이 y): 아래 작은 띠 → 오목 → 위로 크게 튀어나온 처마
  const pts = cfg.profile.map(([d, y]) => new THREE.Vector2(b.r - d, WALL_H - cfg.height + y));
  const geo = new THREE.LatheGeometry(pts, 128);
  const mat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.7, metalness: 0.15, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(b.x, 0, b.z);
  m.layers.set(layer);
  scene.add(m);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(b.r - cfg.bandInset, b.r - cfg.bandInset, cfg.bandH, 128, 1, true),
    new THREE.MeshStandardMaterial({ color: cfg.bandColor, roughness: 0.4, metalness: 0.7, emissive: cfg.bandColor, emissiveIntensity: 0.12, side: THREE.BackSide }));
  band.position.set(b.x, WALL_H - cfg.height + cfg.bandY, b.z);
  band.layers.set(layer);
  scene.add(band);
}
