import * as THREE from 'three';
import { WALL_H } from '../../shared/map/GameMap.js';
import { instancedModel } from './ArchKit.js';
import { getModelLibrary } from './AnimalModels.js';
import { url } from './Images.js';
import { placeModel } from './MapModels.js';

// 둥근 궁전 벽 꾸미기 (2026-12-03 사용자 궁전 아트 4단계 "A 창밖 원경 + B 벽 형태"). 설정은 themes.js palace.ring
//  · 벽 기둥(pilaster): maps.js 가 창 양옆에 놓은 'pilaster' 소품 자리에 기둥 모델 (부딪힘은 맵 데이터, 여기는 그림만)
//  · 하늘 창(skyWindows): 리브 사이 높은 곳(스테인드글라스 위)에 뚫린 아치 창 — 안에 창밖 하늘 파노라마.
//    창 안은 "보는 방향"으로 파노라마를 찍어(skyMaterial) 창이 아니라 진짜 먼 하늘처럼, 움직이면 원경이 따라 바뀐다.
//    진짜 360° 로 찍으면 창(폭 5° 쯤)엔 구름 한 조각만 보여서, 가로로 repeat 번 되풀이하고 세로는 올려다본 각도를 노을 줄에 맞춘다.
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
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// 보는 방향 → 그림 좌표: 가로 = 방위각 × repeat, 세로 = 올려다본 각이 horizonElev 일 때 그림의 horizonV (노을 줄), 1 rad 당 vScale
function skyMaterial(cfg) {
  const v = cfg.view;
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: skyTexture(cfg) },
      tint: { value: new THREE.Color(cfg.tint) },
      k: { value: new THREE.Vector4(v.repeat, v.horizonV, THREE.MathUtils.degToRad(v.horizonElev), v.vScale) },
      top: { value: new THREE.Color(v.topColor) },
      fade: { value: v.topFade },
    },
    vertexShader: `varying vec3 vDir;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint; uniform vec4 k; uniform vec3 top; uniform float fade; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float az = atan(d.x, -d.z) / 6.2831853;
        float el = asin(clamp(d.y, -1.0, 1.0));
        float t = k.y - (el - k.z) * k.w; // 그림 위에서 비율
        vec3 c = texture2D(map, vec2(fract(az * k.x), 1.0 - clamp(t, 0.002, 0.998))).rgb;
        c = mix(top, c, smoothstep(0.0, fade, t)); // 그림 위 끝 너머는 어두운 하늘
        gl_FragColor = vec4(c * tint, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function buildSkyWindows(scene, map, cfg, layer) {
  const b = map.bounds;
  const away = (x, z, list, d) => list.every((q) => Math.hypot(x - q.x, z - q.z) > d);
  const doors = map.doors.map((d) => d.center);
  const passages = (map.annexes || []).map(({ passage: q }) => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }));
  const skyMat = skyMaterial(cfg);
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
    // 코드 창틀 = 모델(cfg.model)을 못 받을 때·받기 전 대체
    const code = new THREE.Group();
    const g = new THREE.Mesh(glass, skyMat);
    g.position.z = 0.02;
    const f = new THREE.Mesh(frameGeo, frameMat);
    const sl = new THREE.Mesh(sill, trimMat);
    sl.position.set(0, -0.06, cfg.depth / 2);
    code.add(g, f, sl);
    const win = cfg.model ? placeModel(cfg.model.name, { fallback: code, decorate: (m) => fitWindowModel(m, cfg, skyMat, layer) }) : code;
    // 벽 안쪽 면(반지름 r)에 붙여 홀 가운데를 보게
    win.position.set(b.x + Math.sin(th) * (b.r - 0.06), y0, b.z - Math.cos(th) * (b.r - 0.06));
    win.rotation.y = -th; // 앞(+z)이 홀 가운데 쪽
    win.traverse((o) => o.layers.set(layer));
    group.add(win);
  }
  scene.add(group);
}

// 창틀 모델(가운데 판이 막힌 돌 아치): 열린 곳 높이가 하늘 창 높이(y1-y0)가 되게 키우고, 등을 벽(z=0)에 붙이고,
// 판 앞(정면에서 쏜 광선이 처음 닿는 곳)에 하늘을 깐다. 열린 곳 비율 open {w, h, y} 은 모델 전체 대비 (themes sky.model)
function fitWindowModel(m, cfg, skyMat, layer) {
  const o = cfg.model.open;
  const box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3());
  const k = (cfg.y1 - cfg.y0) / o.h / size.y;
  m.scale.multiplyScalar(k);
  m.updateMatrixWorld(true);
  box.setFromObject(m);
  const H = box.max.y - box.min.y, W = box.max.x - box.min.x;
  m.position.add(new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y - o.y * H, -box.min.z + (cfg.model.wallGap ?? 0)));
  m.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(0, (o.h / 2) * H, 50), new THREE.Vector3(0, 0, -1));
  const hit = ray.intersectObject(m, true)[0];
  const sky = new THREE.Mesh(new THREE.ShapeGeometry(archShape(o.w * W, o.h * H), 24), skyMat);
  sky.position.set(0, 0, (hit ? hit.point.z : 0.05) + 0.02);
  sky.updateMatrix();
  sky.applyMatrix4(m.matrixWorld.clone().invert()); // m 의 자식으로 (m 의 배율·회전을 되돌려 제자리)
  m.add(sky);
  m.traverse((c) => c.layers.set(layer));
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
