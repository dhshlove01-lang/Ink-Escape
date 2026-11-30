import * as THREE from 'three';
import { FrameRenderer } from '../render/FrameRenderer.js';
import { buildScene, CEILING_LAYER } from '../player/SceneBuilder.js';
import { createMap, PLAYABLE_MAP_IDS } from '../../shared/map/maps.js';
import { themeFor } from '../../config/themes.js';
import { el } from './dom.js';
import { gfx } from '../render/GraphicsSettings.js';
import { MENU_FPS, TITLE_FLYOVER as F } from '../../config/graphics.js';

// 타이틀 화면 뒤에 실제 맵을 띄우고 카메라가 천천히 지나가며 보여 준다. 맵을 번갈아 (PLAYABLE_MAP_IDS — 맵이 늘면 자동으로 들어온다).
// 장면이 바뀔 때는 검게 어두워졌다가 밝아진다 (그 사이에 다음 맵을 만들고 셰이더를 굽는다 → 끊김이 안 보인다).
// 화면(screens.js TitleView)은 만들고 dispose 만 부른다. WebGL 을 못 쓰면 조용히 아무것도 안 한다 (원래 배경 그림이 보인다).

const BLACK_FADE_IN = 0.8; // 맨 처음 나타날 때 (CSS)

export class TitleFlyover {
  constructor(parent, { mapIds = PLAYABLE_MAP_IDS } = {}) {
    this.root = el('div', { class: 'title-fly' });
    this.shade = el('div', { class: 'title-fly-shade' });
    parent.prepend(this.root);
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: gfx.preset.antialias });
    } catch {
      return; // WebGL 없음 → 원래 배경 그림
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.root.append(this.renderer.domElement, this.shade);
    this.camera = new THREE.PerspectiveCamera(F.fov, 1, 0.1, 200);
    this.camera.layers.enable(CEILING_LAYER); // 1인칭처럼 천장도 보인다
    this.order = mapIds.filter((id) => themeFor(id));
    this.next = Math.floor(Math.random() * this.order.length);
    this.worlds = new Map(); // 맵 id → { map, world } (한 번 만든 맵은 다시 쓴다)
    this.fx = null;
    this.shot = null;
    this.time = 0;
    this._last = 0;
    this._shown = false;
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this._offGfx = gfx.onChange(this.onResize);
    this.resize();
    this.startShot();
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      if (now - this._last < 1000 / MENU_FPS - 1) return;
      const dt = Math.min(0.1, (now - (this._last || now)) / 1000);
      this._last = now;
      this.frame(dt);
    };
    this._raf = requestAnimationFrame(loop);
  }

  worldOf(id) {
    let w = this.worlds.get(id);
    if (!w) {
      const map = createMap(id);
      w = { map, world: buildScene(map) };
      this.worlds.set(id, w);
    }
    return w;
  }

  startShot() {
    if (!this.order.length) return;
    const id = this.order[this.next % this.order.length];
    this.next++;
    const { map, world } = this.worldOf(id);
    // 맵마다 후처리 값이 다르다 (밝은 미술실 등) → 장면마다 새로
    this.fx?.dispose();
    this.fx = new FrameRenderer(this.renderer, { ink: { fadeNear: 30, fadeFar: 75 }, post: themeFor(id).post, shadowHz: MENU_FPS });
    this.shot = { id, world, t: 0, path: pickPath(map) };
  }

  frame(dt) {
    const s = this.shot;
    if (!s) return;
    this.time += dt;
    s.t += dt;
    if (s.t >= F.shotSec) {
      this.startShot();
      return this.frame(0);
    }
    const p = s.path;
    const k = s.t / F.shotSec;
    const e = k * k * (3 - 2 * k) * 0.6 + k * 0.4; // 부드럽게 출발·정지하되 멈춰 있지는 않게
    const x = p.ax + (p.bx - p.ax) * e;
    const z = p.az + (p.bz - p.az) * e;
    this.camera.position.set(x, F.height[0] + (F.height[1] - F.height[0]) * e, z);
    const yaw = p.yaw + p.panDir * F.pan * (k - 0.5);
    this.camera.lookAt(x + Math.cos(yaw) * 10, F.lookH, z + Math.sin(yaw) * 10);
    s.world.update(this.time);
    this.fx.begin(s.world.scene, this.camera);
    this.fx.present();
    // 장면 처음·끝에 검게
    const fade = Math.max(1 - s.t / F.fadeSec, (s.t - (F.shotSec - F.fadeSec)) / F.fadeSec, 0);
    this.shade.style.opacity = Math.min(1, fade).toFixed(3);
    if (!this._shown) {
      this._shown = true;
      this.root.style.transition = `opacity ${BLACK_FADE_IN}s`;
      requestAnimationFrame(() => this.root.classList.add('on'));
    }
  }

  resize() {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(gfx.pixelRatio(w));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this.onResize);
    this._offGfx?.();
    this.fx?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss(); // 맵 몇 개를 들고 있었으니 GPU 쪽을 한 번에 비운다 (CharacterStage 와 같은 이유)
    }
    this.worlds.clear();
    this.root.remove();
  }
}

// 카메라가 지나갈 길: 바닥 위 곧은 길(양옆 F.clearance 비어 있음) 중 길고, 끝에서 앞이 트인 것
function pickPath(map) {
  let best = null;
  for (let i = 0; i < 400; i++) {
    const ax = Math.random() * map.worldW, az = Math.random() * map.worldH;
    if (!map.isFloor(ax, az)) continue;
    const yaw = Math.random() * Math.PI * 2;
    const dx = Math.cos(yaw), dz = Math.sin(yaw);
    const len = F.length[0] + Math.random() * (F.length[1] - F.length[0]);
    const bx = ax + dx * len, bz = az + dz * len;
    if (!map.isFloor(bx, bz) || !map.clearPath(ax, az, bx, bz, F.clearance)) continue;
    const view = openDist(map, bx, bz, dx, dz, F.viewMax);
    // 좁은 복도보다 넓게 트인 곳: 길 가운데에서 양옆이 얼마나 트였나
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const side = openDist(map, mx, mz, -dz, dx, F.sideMax) + openDist(map, mx, mz, dz, -dx, F.sideMax);
    const score = len + view + side * 1.5;
    if (!best || score > best.score) best = { score, ax, az, bx, bz, yaw, panDir: Math.random() < 0.5 ? -1 : 1 };
  }
  if (best) return best;
  // 못 찾으면 시작 자리에서 가운데를 본다
  const c = map.bounds ? { x: map.bounds.x, z: map.bounds.z } : { x: map.worldW / 2, z: map.worldH / 2 };
  const sp = Array.isArray(map.spawn) ? map.spawn[0] : map.spawn;
  const ax = sp?.x ?? c.x, az = sp?.z ?? c.z;
  return { ax, az, bx: ax, bz: az, yaw: Math.atan2(c.z - az, c.x - ax), panDir: 1 };
}

// (x,z) 에서 (dx,dz) 쪽으로 바닥이 이어지는 거리 (벽·소품에 닿을 때까지, 최대 max)
function openDist(map, x, z, dx, dz, max) {
  for (let d = 0.5; d <= max; d += 0.5) if (!map.isFloor(x + dx * d, z + dz * d)) return d;
  return max;
}
