// 격자 맵. 충돌·시야·탈출 판정을 담당한다 (그리기는 클라이언트가 따로).
// 좌표: x = 가로(열), z = 세로(행). 칸 하나 = CELL m.
// 둥근 맵: bounds(원) 밖은 벽 (문 입구·붙은 네모 방(annexes)만 예외). 소품: props 중 solid 가 있는 것은 부딪힌다 (방장·클라이언트 같은 데이터).

export const CELL = 2;
export const WALL_H = 14; // 천장 높이 (2026-11-27 사용자 지시: 7 → 2배)
export const VIEW_H = 7.5; // 몬스터 그림·표시·걸린 소품이 올라갈 수 있는 최대 높이 (너무 높으면 안 보임)
export const TILE = { FLOOR: 0, WALL: 1, PILLAR: 2, DOOR: 3 };
const ON_TOP = 0.08; // 발이 소품 윗면보다 이만큼 아래까지는 '위에 있다'로 본다 (한 프레임 낙하 오차)
// 경사 소품(ramp: true — 계단): 앞(소품 +Z 쪽)이 높이 0, 뒤가 h. 발보다 STEP 이내로 높은 곳은 걸어서 오른다 (2026-11-30)
export const STEP = 0.45;

export class GameMap {
  constructor({ id, name, w, h, cells, spawn, doors, torches, roomCenters, rooms = [], bounds = null, annexes = [], props = [], gates = [], pillarShot = null }) {
    this.id = id;
    this.name = name;
    this.w = w;
    this.h = h;
    this.cells = cells;
    this.spawn = spawn;
    this.doors = doors;          // [{ name, cells:[[cx,cy]...], center:{x,z}, dir:{x,z} }]
    this.torches = torches;      // [{ x, z, nx, nz }]
    this.roomCenters = roomCenters;
    this.rooms = rooms;          // [{ x0, z0, x1, z1 }] 월드 좌표 (카메라 위치 계산용)
    this.bounds = bounds;        // { x, z, r } 둥근 바깥벽 (없으면 격자만)
    this.props = props;          // [{ kind, x, z, ry, s, y?, solid?: { r } | { hx, hz }, h?, tall?, ramp?, under? }] — h: 윗면 높이 (올라설 수 있음), ramp: 앞에서 뒤로 0→h 경사(계단, 상자 solid 만)
    //   under: 밑 빈 높이(m) — 키(발 + 몸 높이)가 이 이하인 것은 밑으로 지나간다 (탁자·책상 밑, 2026-11-30 미술실). 다리·가로대는 따로 solid 소품
    this.solids = props.filter((p) => p.solid);
    // 기둥 칸의 총알 모양 (2026-12-03): [{ h, r }] = 높이 h 아래는 반지름 r 인 원기둥 (아래부터). 없으면 칸 전체가 막는다
    this.pillarShot = pillarShot;
    this._pillars = [];
    if (pillarShot) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cells[y * w + x] === TILE.PILLAR) this._pillars.push({ x: (x + 0.5) * CELL, z: (y + 0.5) * CELL });
    // 몸도 기둥 모양으로 (2026-12-03 사용자 "보이지 않는 벽을 모양에 맞추기"): 칸(2m) 대신 받침 반지름(맨 아래 층) 원. 길찾기는 칸 그대로(막힘)
    this._pillarBody = pillarShot ? this._pillars.map((c) => ({ x: c.x, z: c.z, ry: 0, solid: { r: pillarShot[0].r } })) : [];
    this.ramps = this.solids.filter((p) => p.ramp);
    this.openDoor = -1;
    // 레버 문 (2026-12-03 미로): 칸은 바닥(FLOOR)이고, 닫히면 solid() 가 벽으로 본다 → 이동·길찾기·총알·시야가 모두 따라온다
    //  [{ cells:[[cx,cy]...], center:{x,z}, along:'x'|'z'(문판이 놓인 방향), levers:[{ x, z, nx, nz }] }]
    this.gates = gates;
    this.closedGates = new Set();
    this._gateOf = new Map();
    gates.forEach((g, i) => g.cells.forEach(([cx, cy]) => this._gateOf.set(cy * w + cx, i)));
    this._doorOf = new Map();
    doors.forEach((d, i) => d.cells.forEach(([cx, cy]) => this._doorOf.set(cy * w + cx, i)));
    // 문 입구: 둥근 벽이 문 앞을 막지 않게 (문 칸 상자를 안쪽으로 3칸 늘린 사각형)
    this._mouths = doors.map((d) => {
      const xs = d.cells.map((c) => c[0]), ys = d.cells.map((c) => c[1]);
      const m = { x0: Math.min(...xs) * CELL, x1: (Math.max(...xs) + 1) * CELL, z0: Math.min(...ys) * CELL, z1: (Math.max(...ys) + 1) * CELL };
      const k = 3 * CELL;
      if (d.dir.z < 0) m.z1 += k; else if (d.dir.z > 0) m.z0 -= k;
      if (d.dir.x < 0) m.x1 += k; else if (d.dir.x > 0) m.x0 -= k;
      return m;
    });
    // 둥근 맵에 붙은 네모 방·통로 (궁전 양옆, 2026-12-02): 이 상자 안은 둥근 벽 대신 격자 벽이 막는다
    this.annexes = annexes;
    for (const a of annexes) this._mouths.push(a.room, a.passage);
    // 몬스터 길찾기용: 소품이 차지한 칸 (칸 가운데가 소품 안). 경사(계단)는 걸어 오를 수 있으니 길로 둔다
    // _lowCells: 밑으로 지나갈 수 있는 소품(under)을 뺀 것 — 키 작은 몸(underMin 이하)의 길찾기용
    this.underMin = Math.min(...this.solids.filter((p) => p.under !== undefined).map((p) => p.under));
    if (!Number.isFinite(this.underMin)) this.underMin = 0;
    this._propCells = new Set();
    this._lowCells = new Set();
    for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) {
      const hit = this.solids.filter((p) => !p.ramp && insideProp(p, (cx + 0.5) * CELL, (cy + 0.5) * CELL, 0.2));
      if (hit.length) this._propCells.add(cy * w + cx);
      if (hit.some((p) => p.under === undefined)) this._lowCells.add(cy * w + cx);
    }
  }

  // 발을 디딜 높이: 발(y)이 윗면 근처 이상인 소품 중 발밑(반지름 r 원)에 걸친 가장 높은 윗면, 없으면 바닥 0.
  // 경사는 발보다 STEP 이내로 높으면 그 자리 높이 (걸어서 오름)
  groundAt(x, z, r, y) {
    let g = 0;
    for (const p of this.solids) {
      if (p.ramp) {
        if (!insideProp(p, x, z, r)) continue;
        const rh = rampHeight(p, x, z);
        if (rh > g && y >= rh - STEP) g = rh;
        continue;
      }
      if (p.h === undefined || p.h <= g || y < p.h - ON_TOP) continue;
      if (insideProp(p, x, z, r)) g = p.h;
    }
    return g;
  }

  // 경사만 보는 발밑 높이 (봇·몬스터 — 점프하지 않으니 다른 소품 윗면은 안 본다)
  rampGroundAt(x, z, y = 0) {
    let g = 0;
    for (const p of this.ramps) {
      if (!insideProp(p, x, z, 0)) continue;
      const rh = rampHeight(p, x, z);
      if (rh > g && y >= rh - STEP) g = rh;
    }
    return g;
  }

  inMouth(x, z) {
    return this._mouths.some((m) => x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1);
  }

  // 둥근 벽 안인가 (pad 만큼 안쪽까지)
  inBounds(x, z, pad = 0) {
    const b = this.bounds;
    if (!b) return true;
    return Math.hypot(x - b.x, z - b.z) <= b.r - pad || this.inMouth(x, z);
  }

  // 몬스터 길찾기: 벽 + 소품 칸. low = 밑으로 지나갈 수 있는 소품(under)은 길로 본다 (키 작은 몸)
  // r = 몸 반지름: 칸 가운데에서 가장 가까운 벽·소품까지 여유(clearance)가 이보다 작으면 막힌 칸 (큰 몸이 좁은 틈에 끼지 않게)
  blocked(cx, cy, low = false, r = 0) {
    if (this.solid(cx, cy) || (low ? this._lowCells : this._propCells).has(cy * this.w + cx)) return true;
    return r > 0 && this.clearance(cx, cy) < r;
  }

  // 칸 가운데에서 가장 가까운 벽(격자·둥근 벽)·소품 가장자리까지 거리 (m, 최대 CLEAR_MAX). 처음 부를 때 한 번 잰다 (2026-12-01 초대형이 소품 틈에 낌)
  clearance(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return 0;
    if (!this._clear) this._clear = this._measureClearance();
    return this._clear[cy * this.w + cx];
  }

  _measureClearance() {
    const { w, h } = this;
    const out = new Float32Array(w * h);
    const reach = Math.ceil(CLEAR_MAX / CELL) + 1;
    const props = this.solids.filter((p) => !p.ramp);
    for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) {
      const px = (cx + 0.5) * CELL, pz = (cy + 0.5) * CELL;
      let c = CLEAR_MAX;
      for (let y = cy - reach; y <= cy + reach; y++) for (let x = cx - reach; x <= cx + reach; x++) {
        const t = this.tile(x, y);
        if (t !== TILE.WALL && t !== TILE.PILLAR) continue; // 문 칸은 열릴 수 있으니 길로 본다
        const dx = Math.max(x * CELL - px, 0, px - (x + 1) * CELL), dz = Math.max(y * CELL - pz, 0, pz - (y + 1) * CELL);
        c = Math.min(c, Math.hypot(dx, dz));
      }
      if (this.bounds && !this.inMouth(px, pz)) c = Math.min(c, Math.max(0, this.bounds.r - Math.hypot(px - this.bounds.x, pz - this.bounds.z)));
      for (const p of props) c = Math.min(c, propGap(p, px, pz));
      out[cy * w + cx] = c;
    }
    return out;
  }

  // 키(top = 머리 높이)가 이 맵의 모든 under 소품 밑을 지나갈 만큼 작은가
  isLow(top) {
    return this.underMin > 0 && top <= this.underMin;
  }

  setOpenDoor(i) {
    this.openDoor = i;
  }

  setGate(i, closed) {
    if (closed) this.closedGates.add(i);
    else this.closedGates.delete(i);
  }

  gateAt(cx, cy) {
    const g = this._gateOf.get(cy * this.w + cx);
    return g === undefined ? -1 : g;
  }

  tile(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return TILE.WALL;
    return this.cells[cy * this.w + cx];
  }

  solid(cx, cy) {
    const t = this.tile(cx, cy);
    if (t === TILE.FLOOR) return this.closedGates.size > 0 && this.closedGates.has(this._gateOf.get(cy * this.w + cx));
    if (t === TILE.DOOR) return this._doorOf.get(cy * this.w + cx) !== this.openDoor;
    return true;
  }

  solidAt(x, z) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    if (this._pillarAt(cx, cz)) return Math.hypot(x - (cx + 0.5) * CELL, z - (cz + 0.5) * CELL) < this.pillarShot[0].r;
    return this.solid(cx, cz) || !this.inBounds(x, z);
  }

  // 기둥 모양을 따로 보는 기둥 칸인가 (pillarShot 이 있는 맵)
  _pillarAt(cx, cy) {
    return !!this.pillarShot && this.tile(cx, cy) === TILE.PILLAR;
  }

  // 원(플레이어·몬스터)을 벽·둥근 벽·소품 밖으로 밀어낸다.
  // y = 발 높이: 소품 윗면(h)보다 높이 있으면 그 소품은 막지 않는다 (점프해서 위로 넘어가 올라섬). 몬스터는 y 없이 = 늘 막힘
  // top = 머리 높이: 소품 밑 빈 높이(under) 이하면 그 소품 밑으로 지나간다 (모르면 늘 막힘)
  collideCircle(x, z, r, y = 0, top = Infinity) {
    for (let iter = 0; iter < 2; iter++) {
      for (const p of this.solids) {
        if (p.under !== undefined && top <= p.under) continue;
        // 경사: 지금 자리의 경사 높이가 발보다 STEP 이내면 막지 않는다 (앞에서 걸어 들어옴). 옆·뒤는 높아서 막힘
        const over = p.ramp ? y >= rampHeight(p, x, z) - STEP : p.h !== undefined && y >= p.h - ON_TOP;
        if (!over) ({ x, z } = pushOut(p, x, z, r));
      }
      for (const p of this._pillarBody) ({ x, z } = pushOut(p, x, z, r));
      const b = this.bounds;
      if (b && !this.inMouth(x, z)) {
        const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
        if (d > b.r - r) {
          x = b.x + (dx / d) * (b.r - r);
          z = b.z + (dz / d) * (b.r - r);
        }
      }
      const cx0 = Math.floor((x - r) / CELL), cx1 = Math.floor((x + r) / CELL);
      const cy0 = Math.floor((z - r) / CELL), cy1 = Math.floor((z + r) / CELL);
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          if (!this.solid(cx, cy) || this._pillarAt(cx, cy)) continue;
          const minX = cx * CELL, maxX = minX + CELL, minZ = cy * CELL, maxZ = minZ + CELL;
          const px = Math.max(minX, Math.min(x, maxX));
          const pz = Math.max(minZ, Math.min(z, maxZ));
          let dx = x - px, dz = z - pz;
          const d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-9) {
            const d = Math.sqrt(d2);
            x += (dx / d) * (r - d);
            z += (dz / d) * (r - d);
          } else {
            // 중심이 벽 안: 가장 가까운 면으로 — 그 너머도 벽인 면은 빼고 (닫힌 레버 문처럼 넓은 벽 안에서 옆 칸으로만 밀리던 것, 2026-12-03)
            let opts = [[x - minX, -1, 0], [maxX - x, 1, 0], [z - minZ, 0, -1], [maxZ - z, 0, 1]];
            const open = opts.filter(([, sx, sz]) => !this.solid(cx + sx, cy + sz));
            if (open.length) opts = open;
            opts.sort((a, b) => a[0] - b[0]);
            const [d, sx, sz] = opts[0];
            x += sx * (d + r);
            z += sz * (d + r);
          }
        }
      }
    }
    return { x, z };
  }

  // 2D 광선이 벽에 닿는 거리 (DDA). 벽은 충분히 높다고 본다. props = false 면 키 큰 소품은 안 본다(벽만)
  // noPillar: 기둥 칸은 벽으로 보지 않는다 (총알이 기둥 모양을 따로 볼 때 — shotDistance)
  raycast(ox, oz, dx, dz, maxDist, props = true, noPillar = false) {
    const len = Math.hypot(dx, dz);
    if (len < 1e-9) return maxDist;
    dx /= len;
    dz /= len;
    let cx = Math.floor(ox / CELL), cy = Math.floor(oz / CELL);
    const blocks = noPillar ? (x, y) => this.solid(x, y) && this.tile(x, y) !== TILE.PILLAR : (x, y) => this.solid(x, y);
    if (blocks(cx, cy)) return 0;
    const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
    const tDeltaX = Math.abs(CELL / dx), tDeltaZ = Math.abs(CELL / dz);
    let tMaxX = dx !== 0 ? ((dx > 0 ? (cx + 1) * CELL - ox : ox - cx * CELL) / Math.abs(dx)) : Infinity;
    let tMaxZ = dz !== 0 ? ((dz > 0 ? (cy + 1) * CELL - oz : oz - cy * CELL) / Math.abs(dz)) : Infinity;
    let t = 0;
    while (t < maxDist) {
      if (tMaxX < tMaxZ) {
        t = tMaxX;
        tMaxX += tDeltaX;
        cx += stepX;
      } else {
        t = tMaxZ;
        tMaxZ += tDeltaZ;
        cy += stepZ;
      }
      if (t >= maxDist) break;
      if (blocks(cx, cy)) return this._clipRay(ox, oz, dx, dz, t, props);
    }
    return this._clipRay(ox, oz, dx, dz, maxDist, props);
  }

  // 격자 결과 t 를 둥근 벽·키 큰 소품(왕좌 등)으로 더 짧게
  _clipRay(ox, oz, dx, dz, t, props = true) {
    t = this._clipBounds(ox, oz, dx, dz, t);
    if (!props) return t;
    for (const p of this.solids) {
      if (!p.tall) continue;
      const hit = this._propHit(p, ox, oz, dx, dz);
      if (hit < t) t = hit;
    }
    return t;
  }

  // 둥근 바깥벽에 닿는 거리 (없으면 t 그대로)
  _clipBounds(ox, oz, dx, dz, t) {
    const b = this.bounds;
    if (b) {
      const fx = ox - b.x, fz = oz - b.z;
      const bb = fx * dx + fz * dz, c = fx * fx + fz * fz - b.r * b.r;
      if (c < 0) {
        const exit = -bb + Math.sqrt(bb * bb - c);
        if (exit < t && !this.inMouth(ox + dx * exit, oz + dz * exit)) t = exit;
      }
    }
    return t;
  }

  // 키 큰 소품(원으로 봄)에 처음 닿는 거리 (안 닿으면 Infinity). (dx,dz) 는 단위 벡터
  _propHit(p, ox, oz, dx, dz) {
    const rr = p.solid.r ?? Math.max(p.solid.hx, p.solid.hz);
    const fx = ox - p.x, fz = oz - p.z;
    const bb = fx * dx + fz * dz, c = fx * fx + fz * fz - rr * rr;
    const disc = bb * bb - c;
    if (disc < 0) return Infinity;
    const hit = -bb - Math.sqrt(disc);
    return hit > 0 ? hit : Infinity;
  }



  // 총알 (3D 직선, dir 단위 벡터)이 벽·키 큰 소품에 닿는 거리 (2026-12-02 사용자: 케이크 꼭대기에서 쏘면 잘 안 맞음).
  // 벽·둥근 벽은 늘 막는다. 키 큰 소품은 윗면(h)이 있으면 그 위로 지나가는 총알은 통과하고, 위에서 내려오면 윗면에서 멈춘다.
  // 윗면이 없는 키 큰 소품(찬장·석상 등)은 예전처럼 늘 막는다. 내가 그 안에 있으면(올라서 있으면) 들어가는 쪽은 안 본다.
  shotDistance(ox, oy, oz, dx, dy, dz, maxDist) {
    const a = dx * dx + dz * dz;
    let best = maxDist;
    if (a > 1e-12) {
      const h = Math.sqrt(a);
      best = Math.min(best, this.raycast(ox, oz, dx, dz, maxDist * h, false, !!this.pillarShot) / h);
    }
    if (this.pillarShot) best = Math.min(best, this._pillarShotHit(ox, oy, oz, dx, dy, dz, best));
    for (const p of this.solids) {
      if (!p.tall) continue;
      const rr = p.solid.r ?? Math.max(p.solid.hx, p.solid.hz);
      const fx = ox - p.x, fz = oz - p.z;
      const c = fx * fx + fz * fz - rr * rr;
      let tIn, tOut;
      if (a <= 1e-12) {
        if (c > 0) continue;
        tIn = -Infinity; tOut = Infinity;
      } else {
        const b = fx * dx + fz * dz, disc = b * b - a * c;
        if (disc < 0) continue;
        const sq = Math.sqrt(disc);
        tIn = (-b - sq) / a; tOut = (-b + sq) / a;
      }
      if (tOut <= 0) continue;
      const t0 = Math.max(0, tIn);
      if (p.h === undefined) {
        if (tIn > 0) best = Math.min(best, tIn);
        continue;
      }
      if (oy + dy * t0 < p.h) {
        if (tIn > 0) best = Math.min(best, t0); // 옆면에 맞음
        continue;
      }
      if (dy < 0) {
        const tc = (p.h - oy) / dy; // 윗면 높이까지 내려오는 거리
        if (tc < tOut) best = Math.min(best, Math.max(t0, tc));
      }
    }
    return best;
  }

  // 총알이 기둥(pillarShot 원기둥 층들)에 닿는 가장 가까운 거리. 층마다 [반지름 안 구간] ∩ [높이 구간] 의 시작점
  _pillarShotHit(ox, oy, oz, dx, dy, dz, maxDist) {
    let best = maxDist;
    const a = dx * dx + dz * dz;
    for (const p of this._pillars) {
      const fx = ox - p.x, fz = oz - p.z;
      let y0 = 0;
      for (const { h, r } of this.pillarShot) {
        let tIn = -Infinity, tOut = Infinity;
        const c = fx * fx + fz * fz - r * r;
        if (a > 1e-12) {
          const b = fx * dx + fz * dz, disc = b * b - a * c;
          if (disc >= 0) {
            const sq = Math.sqrt(disc);
            tIn = (-b - sq) / a;
            tOut = (-b + sq) / a;
          } else tOut = -Infinity;
        } else if (c > 0) tOut = -Infinity;
        if (Math.abs(dy) > 1e-9) {
          const ta = (y0 - oy) / dy, tb = (h - oy) / dy;
          tIn = Math.max(tIn, Math.min(ta, tb));
          tOut = Math.min(tOut, Math.max(ta, tb));
        } else if (oy < y0 || oy >= h) tOut = -Infinity;
        if (tIn < tOut && tIn > 0 && tIn < best) best = tIn;
        y0 = h;
      }
    }
    return best;
  }

  // 이 점이 기둥(pillarShot) 겉면이면 그 면의 바깥 방향, 아니면 null (총알 자국 붙이기 — client/player/surface.js)
  pillarSurface(x, y, z, eps) {
    for (const p of this._pillars) {
      const ex = x - p.x, ez = z - p.z, d = Math.hypot(ex, ez);
      if (d > CELL) continue;
      let y0 = 0;
      for (const { h, r } of this.pillarShot) {
        if (y >= y0 - eps && y <= h + eps) {
          if (Math.abs(d - r) < eps && d > 1e-6) return { x: ex / d, y: 0, z: ez / d }; // 옆면
          if (d < r + eps && Math.abs(y - h) < eps) return { x: 0, y: 1, z: 0 }; // 층 윗면 (받침 위 등)
          if (d < r + eps && Math.abs(y - y0) < eps && y0 > 0) return { x: 0, y: -1, z: 0 }; // 층 아랫면 (머리 장식 밑)
        }
        y0 = h;
      }
    }
    return null;
  }

  lineOfSight(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az);
    return this.raycast(ax, az, bx - ax, bz - az, d) >= d - 0.05;
  }

  // 높이까지 보는 시야 (2026-11-30 사용자: 케이크 위처럼 높은 곳도 원거리·날개 몬스터가 닿게).
  // 벽은 천장까지라 늘 막고, 키 큰 소품(tall)은 윗면 높이(h)가 있으면 그 위로 지나가는 선은 통과시킨다 (h 가 없으면 늘 막음).
  // lowH: 숫자면 낮은 소품(상자·통·왕좌 발판 등)도 가림으로 친다 — 높이 없는 낮은 소품은 lowH 로 본다
  //  (2026-12-02 사용자 B안: 잉크병을 낮은 소품 뒤에 숨길 수 있게)
  sightLine(ax, ay, az, bx, by, bz, lowH = null) {
    const dx = bx - ax, dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-6) return true;
    if (this.raycast(ax, az, dx, dz, d, false) < d - 0.05) return false; // 벽만
    const ux = dx / d, uz = dz / d;
    for (const q of this.solids) {
      if (!q.tall && lowH === null) continue;
      const p = !q.tall && q.h === undefined ? { ...q, h: lowH } : q;
      if (p.h === undefined) {
        if (this._propHit(p, ax, az, ux, uz) < d) return false;
        continue;
      }
      // 선이 소품 원 안을 지나는 구간 [t0, t1] 에서 가장 낮은 높이가 윗면보다 낮으면 막힘 (높이는 직선이라 양 끝만 보면 된다)
      const rr = p.solid.r ?? Math.max(p.solid.hx, p.solid.hz);
      const fx = ax - p.x, fz = az - p.z;
      const bb = fx * ux + fz * uz, c = fx * fx + fz * fz - rr * rr;
      const disc = bb * bb - c;
      if (disc < 0) continue;
      const t0 = Math.max(0, -bb - Math.sqrt(disc)), t1 = Math.min(d, -bb + Math.sqrt(disc));
      if (t1 <= t0) continue;
      const yAt = (t) => ay + ((by - ay) * t) / d;
      if (Math.min(yAt(t0), yAt(t1)) < p.h) return false;
    }
    return true;
  }

  // 몸 반지름 r 인 것이 a → b 로 곧장 걸어갈 수 있나 (2026-11-29: 큰 보스가 벽 모서리·통·상자에 막혀 제자리걸음하던 것).
  // 가운데·양 옆 가장자리 세 줄로 벽을 보고, 길 위 소품(둥근 것·상자)을 몸 폭만큼 넓혀 본다. 높이 낮은 소품도 막는다(몬스터는 땅에서 움직인다).
  clearPath(ax, az, bx, bz, r, top = Infinity) {
    const dx = bx - ax, dz = bz - az;
    const d = Math.hypot(dx, dz);
    if (d < 1e-6) return true;
    const ux = dx / d, uz = dz / d;
    const side = r * 0.9;
    for (const o of [0, -side, side]) {
      const sx = ax - uz * o, sz = az + ux * o;
      if (this.raycast(sx, sz, dx, dz, d) < d - 0.05) return false;
    }
    for (const p of this.solids) {
      if (p.under !== undefined && top <= p.under) continue;
      const pr = p.solid.r !== undefined ? p.solid.r : Math.hypot(p.solid.hx, p.solid.hz);
      const t = Math.max(0, Math.min(d, (p.x - ax) * ux + (p.z - az) * uz)); // 선분 위 가장 가까운 점
      if (Math.hypot(ax + ux * t - p.x, az + uz * t - p.z) < pr + r * 0.95) return false;
    }
    return true;
  }

  // 열린 문 칸(또는 맵 밖)에 들어왔나
  inOpenDoor(x, z) {
    if (this.openDoor < 0) return false;
    const cx = Math.floor(x / CELL), cy = Math.floor(z / CELL);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return true;
    return this._doorOf.get(cy * this.w + cx) === this.openDoor;
  }

  // 이 위치가 속한 방 (통로면 가장 가까운 방)
  roomAt(x, z) {
    let best = this.rooms[0], bestD = Infinity;
    for (const r of this.rooms) {
      if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
      const d = Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  // 바닥 (둥근 벽 안, 소품 위가 아닌 곳)
  isFloor(x, z) {
    const cx = Math.floor(x / CELL), cy = Math.floor(z / CELL);
    if (this.tile(cx, cy) !== TILE.FLOOR || this._gateOf.has(cy * this.w + cx)) return false; // 레버 문 칸은 바닥으로 안 침 (병·상자가 문 밑에 놓이지 않게)
    if (!this.inBounds(x, z, 0.3)) return false;
    return !this.solids.some((p) => insideProp(p, x, z, 0.3));
  }

  get worldW() {
    return this.w * CELL;
  }

  get worldH() {
    return this.h * CELL;
  }
}

const CLEAR_MAX = 4; // 칸 여유는 이 거리(m)까지만 잰다 (큰 몸 반지름 1.6 보다 넉넉히)

// 점에서 소품 가장자리까지 거리 (안이면 0)
function propGap(p, x, z) {
  const s = p.solid;
  if (s.r !== undefined) return Math.max(0, Math.hypot(x - p.x, z - p.z) - s.r);
  const c = Math.cos(p.ry || 0), sn = Math.sin(p.ry || 0);
  const lx = (x - p.x) * c - (z - p.z) * sn, lz = (x - p.x) * sn + (z - p.z) * c;
  return Math.hypot(Math.max(0, Math.abs(lx) - s.hx), Math.max(0, Math.abs(lz) - s.hz));
}

// 소품 모양(원 또는 ry 로 돈 상자) 안인가 (pad 만큼 넓혀서)
function insideProp(p, x, z, pad = 0) {
  const s = p.solid;
  if (s.r !== undefined) return Math.hypot(x - p.x, z - p.z) < s.r + pad;
  const c = Math.cos(p.ry || 0), sn = Math.sin(p.ry || 0);
  const lx = (x - p.x) * c - (z - p.z) * sn, lz = (x - p.x) * sn + (z - p.z) * c;
  return Math.abs(lx) < s.hx + pad && Math.abs(lz) < s.hz + pad;
}

// 경사 소품의 그 자리 높이: 소품 앞(+Z, 로컬 lz = +hz)이 0, 뒤(lz = -hz)가 h. 상자 밖이면 가까운 끝 값
export function rampHeight(p, x, z) {
  const sn = Math.sin(p.ry || 0), c = Math.cos(p.ry || 0);
  const lz = (x - p.x) * sn + (z - p.z) * c;
  const t = Math.max(0, Math.min(1, (p.solid.hz - lz) / (2 * p.solid.hz)));
  return p.h * t;
}

// 원(x,z,r)을 소품 밖으로
function pushOut(p, x, z, r) {
  const s = p.solid;
  if (s.r !== undefined) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), min = s.r + r;
    if (d >= min) return { x, z };
    if (d < 1e-6) return { x: p.x + min, z };
    return { x: p.x + (dx / d) * min, z: p.z + (dz / d) * min };
  }
  // 돈 상자: 소품 좌표로 바꿔 가장 가까운 점에서 밀어낸 뒤 되돌린다
  const c = Math.cos(p.ry || 0), sn = Math.sin(p.ry || 0);
  let lx = (x - p.x) * c - (z - p.z) * sn, lz = (x - p.x) * sn + (z - p.z) * c;
  const qx = Math.max(-s.hx, Math.min(lx, s.hx)), qz = Math.max(-s.hz, Math.min(lz, s.hz));
  let dx = lx - qx, dz = lz - qz;
  const d = Math.hypot(dx, dz);
  if (d >= r) return { x, z };
  if (d > 1e-6) {
    lx = qx + (dx / d) * r;
    lz = qz + (dz / d) * r;
  } else {
    // 중심이 상자 안: 가까운 면으로
    const ex = s.hx - Math.abs(lx), ez = s.hz - Math.abs(lz);
    if (ex < ez) lx = Math.sign(lx || 1) * (s.hx + r);
    else lz = Math.sign(lz || 1) * (s.hz + r);
  }
  return { x: p.x + lx * c + lz * sn, z: p.z - lx * sn + lz * c };
}
