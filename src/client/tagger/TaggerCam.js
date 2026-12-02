import * as THREE from 'three';
import { FrameRenderer } from '../render/FrameRenderer.js';
import { minPlayerDist } from '../../shared/augmentMath.js';
import { Emitter } from '../Emitter.js';
import { PSTATE, STATUS_BIT } from '../../shared/protocol.js';
import { WorldRenderer, SILENT } from '../render/WorldRenderer.js';
import { gfx } from '../render/GraphicsSettings.js';
import { themeFor } from '../../config/themes.js';
import { WALL_H, CELL } from '../../shared/map/GameMap.js';

const _top = new THREE.Vector3();

// 술래 왼쪽 화면의 3D 무대. 두 가지 모드:
//   'top'    = 던전 전체를 위에서 비스듬히 내려다보는 실시간 3D 탑뷰 (IMPORTANT: 소환 위치 고르기)
//   playerId = 그 플레이어 머리 위·뒤에서 따라가는 카메라 (기존 구석 카메라 기능)
// 바닥을 클릭·드래그하면 소환 위치를 고른다 ('pick' 이벤트, 2D 탑뷰와 같은 형식).
// 천장은 레이어 1 이라 여기(레이어 0)에서는 보이지 않는다.

const TOP_PITCH = 0.76; // 지평선 기준 약 43° — 벽 옆면이 크게 보여 3D 디오라마처럼 읽힌다
// 격자 미로 맵(궁전 같은 둥근 홀이 아닌 맵)은 벽이 빽빽해 43°로는 뒤쪽 복도가 벽에 가린다 → 더 위에서 내려다본다
const GRID_TOP_PITCH = 0.95; // 약 54°
const TOP_DIST = 60;

// 둥근 맵(궁전) 탑뷰 맞춤 점: 네모 격자 귀퉁이(빈 곳) 대신 실제로 보이는 것 — 둥근 벽 테두리 + 양옆 네모 방(벽 한 칸 포함), 벽 위끝까지.
//  2026-12-02 궁전 양옆 네모 방이 생겨 격자가 가로로 길어지자 기본 확대(0.82)에서 방이 화면 밖으로 잘렸다
function roundFitPoints(m) {
  const b = m.bounds, pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const y of [0, WALL_H]) pts.push(new THREE.Vector3(b.x + Math.sin(a) * (b.r + 2.2), y, b.z + Math.cos(a) * (b.r + 2.2)));
  }
  for (const { room: r } of m.annexes || []) {
    for (const [x, z] of [[r.x0 - CELL, r.z0 - CELL], [r.x1 + CELL, r.z0 - CELL], [r.x0 - CELL, r.z1 + CELL], [r.x1 + CELL, r.z1 + CELL]]) {
      for (const y of [0, WALL_H]) pts.push(new THREE.Vector3(x, y, z));
    }
  }
  return pts;
}
// 플레이어 관전 카메라 (2026-11-29 사용자: 배틀그라운드 관전처럼) — 캐릭터 뒤 어깨 너머에서 보고,
// 오른쪽 버튼을 누른 채 끌면 돌리고(돌린 방향 유지), 휠로 거리. 벽에 막히면 카메라가 앞으로 당겨진다.
const FOLLOW = {
  dist: 3.5, minDist: 1.8, maxDist: 9, // 머리에서 카메라까지(m)
  head: 1.45, // 바라보는 높이(m)
  shoulder: 0.6, // 오른쪽 어깨 쪽으로 비키는 거리(m)
  pitch: 0.22, minPitch: -0.25, maxPitch: 1.15, // 내려다보는 각(rad)
  sens: 0.005, // 마우스 1px 당 회전(rad)
  wallPad: 0.35, // 벽에서 띄우는 거리(m)
};
// 탑뷰 돌리기 (2026-12-01 사용자: 벽에 가려진 곳에 소환하기 불편 → 오른쪽 버튼 끌기로 돌림). 맵 가운데를 축으로
//  좌우 = 둘러보기(yaw), 위아래 = 기울기(pitch). 끌지 않고 우클릭만 하면 예전처럼 소환 취소
const TOP_ROT = { sens: 0.006, minPitch: 0.55, maxPitch: 1.4, dragPx: 4 };
const RENDER_FPS = 40; // 술래는 천천히 봐도 되므로 3D 를 40fps 로만 그린다 (성능)

export class TaggerCam extends Emitter {
  constructor({ session, palette, attributes, balance }) {
    super();
    this.session = session;
    this.palette = palette;
    this.attributes = attributes;
    this.b = balance;
    this.mode = 'top';
    this.followId = null;
    this.target = null;
    this.hover = null;
    this.dragging = false;
    this.zoom = 0.82; // 1 = 맵 전체, 작을수록 확대 (마우스 휠)
    this.fitDist = 120;
    this.ready = false;
    this._acc = 0;
    this.root = document.createElement('div');
    this.root.className = 'stage3d';

    // 오른쪽 버튼으로 끌어 돌렸으면 그 우클릭은 소환 취소로 쓰지 않는다 (TaggerView 의 contextmenu 보다 먼저 등록됨)
    this.root.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this._rotDragged) {
        this._rotDragged = false;
        e.stopImmediatePropagation();
      }
    });
    this.topYaw = 0;
    this.topPitch = null; // init 에서 맵 종류에 따라
    this.orbit = { yaw: null, pitch: FOLLOW.pitch, dist: FOLLOW.dist }; // yaw null = 처음엔 캐릭터 뒤
    this.root.addEventListener('pointerdown', (e) => {
      if (e.button === 2) {
        // 오른쪽 버튼 끌기 = 카메라 돌리기 (관전: 캐릭터 둘레, 탑뷰: 맵 가운데 둘레). 왼쪽 클릭은 그대로 소환 자리
        this.rotating = { x: e.clientX, y: e.clientY, moved: 0 };
        try { this.root.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
        return;
      }
      if (e.button !== 0) return;
      this.dragging = true;
      this.hover = this.pickFloor(e);
      try { this.root.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    });
    this.root.addEventListener('pointermove', (e) => {
      if (this.rotating && this.mode === 'top') {
        const dx = e.clientX - this.rotating.x, dy = e.clientY - this.rotating.y;
        this.rotating.moved += Math.abs(dx) + Math.abs(dy);
        this.topYaw -= dx * TOP_ROT.sens;
        this.topPitch = Math.max(TOP_ROT.minPitch, Math.min(TOP_ROT.maxPitch, this.topPitch + dy * TOP_ROT.sens));
        this.rotating.x = e.clientX;
        this.rotating.y = e.clientY;
        this.aimTop();
        return;
      }
      if (this.rotating) {
        this.rotating.moved = (this.rotating.moved || 0) + Math.abs(e.clientX - this.rotating.x) + Math.abs(e.clientY - this.rotating.y);
        const o = this.orbit;
        if (o.yaw !== null) o.yaw -= (e.clientX - this.rotating.x) * FOLLOW.sens;
        o.pitch = Math.max(FOLLOW.minPitch, Math.min(FOLLOW.maxPitch, o.pitch + (e.clientY - this.rotating.y) * FOLLOW.sens));
        this.rotating.x = e.clientX;
        this.rotating.y = e.clientY;
        return;
      }
      const w = this.pickFloor(e);
      this.hover = w;
      if (this.dragging && w) this.emit('hover', w);
    });
    this.root.addEventListener('pointerup', (e) => {
      if (e.button === 2) {
        this._rotDragged = (this.rotating?.moved || 0) > TOP_ROT.dragPx;
        this.rotating = null;
        return;
      }
      if (e.button !== 0 || !this.dragging) return;
      this.dragging = false;
      const w = this.pickFloor(e) || this.hover;
      if (w) {
        this.target = w;
        this.emit('pick', w);
      }
    });
    this.root.addEventListener('pointerleave', () => (this.hover = null));
    this.root.addEventListener('wheel', (e) => {
      if (this.mode !== 'top') {
        e.preventDefault();
        this.orbit.dist = Math.max(FOLLOW.minDist, Math.min(FOLLOW.maxDist, this.orbit.dist + (e.deltaY > 0 ? 0.6 : -0.6)));
        return;
      }
      e.preventDefault();
      this.zoom = Math.max(0.42, Math.min(1, this.zoom + (e.deltaY > 0 ? 0.07 : -0.07)));
      this.applyTopDistance();
    }, { passive: false });
  }

  init() {
    if (this.ready) return;
    this.ready = true;
    this.renderer = new THREE.WebGLRenderer({ antialias: gfx.preset.antialias });
    // 위에서 멀리 보므로 잉크 선은 늦게 흐려짐. 탑뷰는 맵 전체를 읽어야 하므로 비네팅을 줄이고 조금 더 밝게
    // 밝은 맵(미술실)은 테마 topPost 로 노출을 낮춘다 (config/themes.js)
    // 술래 3D 뷰는 블룸 끔 (2026-12-02 사용자: 탑뷰는 모든 맵 빛 번짐 없이 선명하게만 — 흰 벽·바닥이 하얗게 번졌다)
    this.fx = new FrameRenderer(this.renderer, { ink: { fadeNear: 70, fadeFar: 150 }, post: { exposure: 1.62, vignette: 0.1, ...themeFor(this.session.map?.id).topPost, bloom: 0 } });
    this._offGfx = gfx.onChange(() => this.resize()); // 그래픽 설정·자동 해상도가 바뀌면
    this.renderer.setPixelRatio(gfx.pixelRatio(this.root.clientWidth || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.root.append(this.renderer.domElement);

    this.view3d = new WorldRenderer({ session: this.session, palette: this.palette, attributes: this.attributes, balance: this.b, sfx: SILENT, skipPlayerId: null });
    this.scene = this.view3d.scene;
    this.fog = this.scene.fog;

    // 위에서 비추는 빛 — 탑뷰에서 방 구조가 또렷하게 읽히도록 (이 화면에만)
    this.topLight = new THREE.DirectionalLight(0xe6ecff, 2.6);
    this.topLight.position.set(0.72, 0.62, 0.5); // 비스듬한 빛 → 벽 옆면이 밝고 반대쪽은 어둡게 (깊이)
    this.scene.add(this.topLight);
    this.topLight.target.position.set(0, 0, 0);
    this.scene.add(this.topLight.target);
    // (보조 빛·주변광은 뺐다 — 조명 수 = 픽셀마다 계산량. 장면의 반구광이 이미 밝힘)

    const m = this.session.map;
    this.center = new THREE.Vector3(m.worldW / 2, 0, m.worldH / 2);
    this.topCam = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
    this.topPitch = m.bounds ? TOP_PITCH : GRID_TOP_PITCH;
    if (m.bounds) this.zoom = 1; // 둥근 맵은 맞춤 점이 이미 보이는 것만이라 처음엔 전체 (roundFitPoints)
    this.topDir = new THREE.Vector3();
    this._setTopDir();
    this.topCam.position.copy(this.center).addScaledVector(this.topDir, TOP_DIST);
    this.topCam.lookAt(this.center);

    this.followCam = new THREE.PerspectiveCamera(65, 1, 0.1, 220); // 어깨 너머 관전이라 조금 넓게
    this.camPos = new THREE.Vector3();
    this.lookAt = new THREE.Vector3();
    this.snap = true;

    // 소환 위치 표시 (고른 자리 = 밝은 원, 마우스 위치 = 옅은 원)
    this.marker = this.makeRing(0.9, 1.4, 0x78ffa0, 0.95);
    this.markerFill = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), new THREE.MeshBasicMaterial({ color: 0x78ffa0, transparent: true, opacity: 0.16, depthWrite: false }));
    this.markerFill.rotation.x = -Math.PI / 2;
    this.scene.add(this.marker, this.markerFill);
    this.hoverRing = this.makeRing(0.9, 1.4, 0xffffff, 0.45);
    this.hoverRing.scale.setScalar(0.8);
    this.scene.add(this.hoverRing);

    // 플레이어 주변 소환 금지 원
    const r = this.b.spawn.minPlayerDist;
    this.noGeo = new THREE.RingGeometry(r - 0.22, r, 64);
    this.noMat = new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
    this.noRings = new Map();

    // 따라가는 플레이어 머리 위 화살표
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), new THREE.MeshBasicMaterial({ color: 0xffd34d }));
    this.arrow.rotation.x = Math.PI;
    this.scene.add(this.arrow);

    this.ray = new THREE.Raycaster();
    this.floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.wallTop = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WALL_H); // 벽 윗면 높이
    // 궁전 양옆 네모 방: 술래 화면에선 벽이 annexCut 높이로 잘려 보인다 (PalaceBuilder.buildCutWalls) → 그 안을 고를 땐 그 높이로 잰다
    const cut = themeFor(this.session.map?.id).annexCut;
    this.annexTop = cut ? new THREE.Plane(new THREE.Vector3(0, 1, 0), -cut) : null;
    this.buildContactShadows();
    this.applyMode();
    this.resize();
  }

  // 벽 밑 그림지 (탑뷰에서 벽이 바닥에서 솟은 것으로 보이게) — 바닥에 깔리는 그라데이션 판
  buildContactShadows() {
    const m = this.session.map;
    const CELL = 2;
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.72)');
    grd.addColorStop(0.45, 'rgba(0,0,0,0.34)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c);

    const jobs = [];
    for (let y = 0; y < m.h; y++) {
      for (let x = 0; x < m.w; x++) {
        if (m.tile(x, y) !== 0) continue; // FLOOR
        const cx = (x + 0.5) * CELL, cz = (y + 0.5) * CELL;
        const solid = (dx, dy) => m.tile(x + dx, y + dy) !== 0;
        if (solid(0, -1)) jobs.push([cx, cz - CELL / 2 + 1.1, 0]);
        if (solid(0, 1)) jobs.push([cx, cz + CELL / 2 - 1.1, Math.PI]);
        if (solid(-1, 0)) jobs.push([cx - CELL / 2 + 1.1, cz, Math.PI / 2]);
        if (solid(1, 0)) jobs.push([cx + CELL / 2 - 1.1, cz, -Math.PI / 2]);
      }
    }
    if (!jobs.length) return;
    const geo = new THREE.PlaneGeometry(CELL * 1.04, 2.2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false });
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -2;
    const inst = new THREE.InstancedMesh(geo, mat, jobs.length);
    const dummy = new THREE.Object3D();
    jobs.forEach(([x, z, ry], i) => {
      dummy.position.set(x, 0.03, z);
      dummy.rotation.set(0, ry, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    this.scene.add(inst);
    this.shadows = inst;
  }

  makeRing(inner, outer, color, opacity) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    return ring;
  }

  get camera() {
    return this.mode === 'top' ? this.topCam : this.followCam;
  }

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.followId = mode === 'top' ? null : mode;
    if (mode !== 'top') {
      this.snap = true;
      this.orbit.yaw = null; // 새로 관전할 때는 그 캐릭터 뒤에서 시작
    }
    if (this.ready) this.applyMode();
  }

  applyMode() {
    const top = this.mode === 'top';
    this.scene.fog = top ? null : this.fog; // 탑뷰는 카메라가 멀어서 안개에 다 잠긴다
    this.topLight.intensity = top ? 3.4 : 0.2;
    this.arrow.visible = !top;
    this.hoverRing.visible = false;
  }

  resize() {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    if (!w || !h) return;
    // 자동 해상도 배율(gfx.scale)도 본다 — 예전엔 크기·품질만 봐서 배율이 바뀌어도 탑뷰 해상도가 그대로였다 (2026-11-30)
    if (w === this._cw && h === this._ch && gfx.level === this._lv && gfx.scale === this._sc) return;
    this._cw = w;
    this._ch = h;
    this._lv = gfx.level;
    this._sc = gfx.scale;
    this.renderer.setPixelRatio(gfx.pixelRatio(w));
    this.renderer.setSize(w, h);
    const aspect = w / h;
    this.followCam.aspect = aspect;
    this.followCam.updateProjectionMatrix();

    this.topCam.aspect = aspect;
    this.topCam.updateProjectionMatrix();
    this._fitTop();
  }

  // 카메라가 맵 가운데에서 어느 쪽·얼마나 위에 있나 (topYaw·topPitch → 단위 벡터)
  _setTopDir() {
    const cp = Math.cos(this.topPitch);
    this.topDir.set(Math.sin(this.topYaw) * cp, Math.sin(this.topPitch), Math.cos(this.topYaw) * cp);
  }

  // 오른쪽 버튼으로 돌린 뒤: 방향을 바꾸고 맵이 다 들어오는 거리를 다시 잰다
  aimTop() {
    if (!this.ready) return;
    this._setTopDir();
    this._fitTop();
  }

  // 탑뷰: 원근 카메라를 비스듬히 두고, 맵 네 귀가 화면에 다 들어오는 거리를 찾는다
  _fitTop() {
    const m = this.session.map;
    const corners = m.bounds ? roundFitPoints(m) : [[0, 0], [m.worldW, 0], [0, m.worldH], [m.worldW, m.worldH]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    let lo = 8, hi = 420;
    for (let i = 0; i < 22; i++) {
      const d = (lo + hi) / 2;
      this.topCam.position.copy(this.center).addScaledVector(this.topDir, d);
      this.topCam.lookAt(this.center);
      this.topCam.updateMatrixWorld();
      let ok = true;
      for (const c of corners) {
        const p = c.clone().project(this.topCam);
        if (Math.abs(p.x) > 0.96 || Math.abs(p.y) > 0.99) { ok = false; break; }
      }
      if (ok) hi = d;
      else lo = d;
    }
    this.fitDist = hi;
    this.applyTopDistance();
  }

  // 탑뷰 거리 (휠 확대·축소)
  applyTopDistance() {
    if (!this.ready) return;
    this.topCam.position.copy(this.center).addScaledVector(this.topDir, this.fitDist * this.zoom * 0.99);
    this.topCam.lookAt(this.center);
    this.topCam.updateMatrixWorld();
  }

  pickFloor(e) {
    if (!this.ready) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return null;
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(this.floor, hit)) return null;
    const m = this.session.map;
    if (hit.x < 0 || hit.z < 0 || hit.x > m.worldW || hit.z > m.worldH) return null;
    // 벽 윗면·옆면에 먼저 닿으면 그 너머 바닥은 고르지 않는다 (2026-12-02 사용자: 벽 안·벽 뒤에 배치 X).
    // 시선이 벽 높이로 내려오는 자리(카메라가 벽보다 낮으면 카메라)부터 바닥까지 벽에 막히는지 2D 로 본다
    const inAnnex = this.annexTop && (m.annexes || []).some(({ room: r, passage: q }) => [r, q].some((b) => hit.x >= b.x0 && hit.x <= b.x1 && hit.z >= b.z0 && hit.z <= b.z1));
    const top = inAnnex ? this.annexTop : this.wallTop;
    const from = this.camera.position.y > -top.constant && this.ray.ray.intersectPlane(top, _top) ? _top : this.camera.position;
    const dx = hit.x - from.x, dz = hit.z - from.z, d = Math.hypot(dx, dz);
    if (d > 1e-3 && m.raycast(from.x, from.z, dx, dz, d, false) < d - 0.05) return null;
    return { x: hit.x, z: hit.z };
  }

  // 관전 카메라 자리: 머리에서 orbit 방향 뒤로 dist, 오른쪽 어깨 쪽으로 shoulder. 벽이 가리면 당겨진다.
  //  yaw 는 '카메라가 캐릭터 뒤 어느 쪽에 있는가' — 플레이어 yaw 와 같으면 정확히 등 뒤 (처음 한 번 맞추고 그 뒤로는 돌린 대로)
  followSpot(p) {
    const o = this.orbit;
    if (o.yaw === null) o.yaw = p.yaw || 0;
    const cp = Math.cos(o.pitch), sp = Math.sin(o.pitch);
    const bx = Math.sin(o.yaw) * cp, bz = Math.cos(o.yaw) * cp; // 뒤쪽(수평)
    const rx = Math.cos(o.yaw), rz = -Math.sin(o.yaw); // 오른쪽
    const hx = p.x + rx * FOLLOW.shoulder, hz = p.z + rz * FOLLOW.shoulder;
    let d = o.dist;
    const map = this.session.map;
    const flat = Math.hypot(bx, bz);
    if (flat > 1e-4) {
      const hit = map.raycast(hx, hz, bx, bz, d * flat); // 수평 거리로 벽 검사
      if (hit < d * flat) d = Math.max(0.4, hit / flat - FOLLOW.wallPad);
    }
    return {
      pos: new THREE.Vector3(hx + bx * d, FOLLOW.head + sp * d, hz + bz * d),
      look: new THREE.Vector3(hx, FOLLOW.head - 0.1, hz),
    };
  }

  updateRings() {
    const live = new Set();
    for (const p of this.session.players()) {
      if (p.st !== PSTATE.ALIVE || p.bits & STATUS_BIT.AFK) continue;
      live.add(p.id);
      let ring = this.noRings.get(p.id);
      if (!ring) {
        ring = new THREE.Mesh(this.noGeo, this.noMat);
        ring.rotation.x = -Math.PI / 2;
        this.scene.add(ring);
        this.noRings.set(p.id, ring);
      }
      const pp = this.session.playerPos(p.id) || p;
      ring.position.set(pp.x, 0.06, pp.z);
      ring.scale.setScalar(minPlayerDist(this.b, this.session.taggerAugs) / this.b.spawn.minPlayerDist); // 그림자 소환이면 작아짐
    }
    for (const [id, ring] of this.noRings) {
      if (!live.has(id)) {
        this.scene.remove(ring);
        this.noRings.delete(id);
      }
    }
  }

  render(dt, time, target, targetValid) {
    this.init();
    this.resize();
    const top = this.mode === 'top';
    if (!top) {
      const p = this.followId && this.session.playerPos(this.followId);
      if (p) {
        const { pos: want, look } = this.followSpot(p);
        if (this.snap) {
          this.camPos.copy(want);
          this.lookAt.copy(look);
          this.snap = false;
        } else {
          // 관전은 딱 붙어 따라간다 (늦게 따라오면 어깨 너머 시점이 흔들려 보인다)
          this.camPos.lerp(want, 1 - Math.exp(-dt * 12));
          this.lookAt.lerp(look, 1 - Math.exp(-dt * 16));
        }
        this.followCam.position.copy(this.camPos);
        this.followCam.lookAt(this.lookAt);
        this.arrow.visible = this.orbit.dist > 5; // 가까운 관전에서는 머리 위 화살표가 화면을 가린다
        this.arrow.position.set(p.x, 2.6 + Math.sin(time * 4) * 0.2, p.z);
        this.arrow.rotation.y = time * 2;
      }
    }

    this.marker.visible = this.markerFill.visible = !!target;
    if (target) {
      const color = targetValid ? 0x78ffa0 : 0xff5050;
      this.marker.position.set(target.x, 0.07, target.z);
      this.marker.material.color.set(color);
      this.markerFill.position.set(target.x, 0.04, target.z);
      this.markerFill.material.color.set(color);
      this.marker.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
    }
    if (this.hover && !this.dragging) {
      this.hoverRing.visible = true;
      this.hoverRing.position.set(this.hover.x, 0.05, this.hover.z);
      this.hoverRing.material.color.set(this.hoverValid ? 0xffffff : 0xff8080);
    } else {
      this.hoverRing.visible = false;
    }
    this.updateRings();

    // 40fps 로만 그린다 (플레이어 화면과 동시에 돌아도 부담 없게)
    this._acc += dt;
    if (this._acc < 1 / RENDER_FPS) return;
    this._acc = 0;
    this.view3d.update(dt, time, this.camera);
    this.fx.begin(this.scene, this.camera);
    this.fx.present();
  }

  dispose() {
    if (!this.ready) return;
    this.view3d.dispose();
    this._offGfx?.();
    this.fx.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // dispose 만으로는 GPU 텍스처·버퍼가 GC 될 때까지 남는다 → 판이 끝나면 바로 비운다 (2026-11-29)
    this.root.remove();
  }
}
