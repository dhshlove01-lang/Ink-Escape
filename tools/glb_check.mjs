// GLB 깨짐 검사 (2026-11-30 사용자: "ComfyUI 작업할 때 그래픽 안 깨지게 — 일부러 깨뜨린 모양 제외").
// TRELLIS 결과·면 줄이기에서 생기는 구멍·뜯김·떠 있는 조각을 숫자로 잡는다 (설치 없음, Node 만).
//
//   node tools/glb_check.mjs <a.glb> [b.glb ...] [--json]
//   → 모델마다 OK / BROKEN 과 이유. 하나라도 BROKEN 이면 종료 코드 1
//
// 보는 것 (텍스처 이음새에서 갈라진 정점은 위치로 합쳐서 본다):
//  · 구멍: 삼각형 하나에만 쓰인 모서리(열린 모서리)를 이어 고리로 만들고, 큰 고리(모델 크기의 HOLE_BIG 이상) 개수
//  · 뜯김: 열린 모서리 비율이 OPEN_MAX 를 넘으면
//  · 떠 있는 조각: 전체 삼각형의 ISLAND_MIN 보다 작은 덩어리가 ISLAND_MAX 개를 넘으면
// 일부러 깨진 모양(부서진 타일·잔해 등)은 이 검사에서 빼고 쓴다 (comfy_trellis.mjs 의 --broken-ok).

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

export const LIMITS = {
  OPEN_MAX: 0.002, // 열린 모서리 / 전체 모서리
  HOLE_BIG: 0.03, // 구멍 고리 둘레 / 모델 대각선 — 이보다 크면 눈에 보이는 구멍
  HOLE_BIG_MAX: 0, // 큰 구멍 허용 개수
  ISLAND_MIN: 0.002, // 이보다 작은 덩어리(삼각형 비율) = 떠 있는 부스러기
  ISLAND_MAX: 6,
  FLIP_MAX: 0.001, // 방향이 어긋난 모서리 비율 — 뒤집힌 면
  NONMANIFOLD_MAX: 0.001, // 세 면 이상이 만난 모서리 비율 — 겹치거나 접힌 면
};

export function readGlbMeshes(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB 가 아님');
  const jLen = buf.readUInt32LE(12);
  const j = JSON.parse(buf.subarray(20, 20 + jLen).toString('utf8'));
  const binStart = 20 + jLen + 8;
  const bin = buf.subarray(binStart, binStart + buf.readUInt32LE(20 + jLen));
  const read = (ai) => {
    const a = j.accessors[ai];
    const bv = j.bufferViews[a.bufferView];
    const off = (bv.byteOffset || 0) + (a.byteOffset || 0);
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    const stride = bv.byteStride || comps * T.BYTES_PER_ELEMENT;
    const out = new (T === Float32Array ? Float32Array : Uint32Array)(a.count * comps);
    const dv = new DataView(bin.buffer, bin.byteOffset + off);
    for (let i = 0; i < a.count; i++) {
      for (let c = 0; c < comps; c++) {
        const p = i * stride + c * T.BYTES_PER_ELEMENT;
        out[i * comps + c] = T === Float32Array ? dv.getFloat32(p, true) : T === Uint32Array ? dv.getUint32(p, true) : T === Uint16Array ? dv.getUint16(p, true) : dv.getUint8(p);
      }
    }
    return out;
  };
  const meshes = [];
  for (const m of j.meshes || []) {
    for (const pr of m.primitives) {
      if (pr.mode !== undefined && pr.mode !== 4) continue; // 삼각형만
      const pos = read(pr.attributes.POSITION);
      const idx = pr.indices !== undefined ? read(pr.indices) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
      meshes.push({ pos, idx });
    }
  }
  return meshes;
}

export function checkMeshes(meshes, L = LIMITS) {
  // 모든 조각을 한 덩어리로 (위치가 같은 정점은 합친다)
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const { pos } of meshes) for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) {
    min[c] = Math.min(min[c], pos[i + c]);
    max[c] = Math.max(max[c], pos[i + c]);
  }
  const diag = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1;
  const q = diag * 1e-5;
  const ids = new Map();
  const P = [];
  const weld = (x, y, z) => {
    const k = Math.round(x / q) + ',' + Math.round(y / q) + ',' + Math.round(z / q);
    let id = ids.get(k);
    if (id === undefined) {
      id = P.length / 3;
      ids.set(k, id);
      P.push(x, y, z);
    }
    return id;
  };
  const tris = [];
  for (const { pos, idx } of meshes) {
    const map = new Int32Array(pos.length / 3).fill(-1);
    const v = (i) => (map[i] >= 0 ? map[i] : (map[i] = weld(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
    for (let t = 0; t < idx.length; t += 3) {
      const a = v(idx[t]), b = v(idx[t + 1]), c = v(idx[t + 2]);
      if (a !== b && b !== c && a !== c) tris.push(a, b, c);
    }
  }
  const nT = tris.length / 3;
  // 모서리 세기 + 방향: 바르게 이어진 면이면 같은 모서리를 두 삼각형이 반대 방향으로 지난다.
  // 같은 방향이면 한쪽 면이 뒤집힌 것 → 그 면은 뒤에서 보여 투명해진다(바닥·뒤가 비침)
  const edges = new Map();
  const dirs = new Map();
  const ek = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  for (let t = 0; t < tris.length; t += 3) {
    for (const [a, b] of [[tris[t], tris[t + 1]], [tris[t + 1], tris[t + 2]], [tris[t + 2], tris[t]]]) {
      const k = ek(a, b);
      edges.set(k, (edges.get(k) || 0) + 1);
      dirs.set(k, (dirs.get(k) || 0) + (a < b ? 1 : -1));
    }
  }
  let flipped = 0, nonManifold = 0;
  for (const [k, n] of edges) {
    if (n === 2 && dirs.get(k) !== 0) flipped++;
    if (n > 2) nonManifold++;
  }
  const open = [];
  for (const [k, n] of edges) if (n === 1) open.push([Math.floor(k / 4194304), k % 4194304]);
  // 열린 모서리 → 고리(연결 덩어리)마다 둘레
  const adj = new Map();
  for (const [a, b] of open) {
    (adj.get(a) || adj.set(a, []).get(a)).push(b);
    (adj.get(b) || adj.set(b, []).get(b)).push(a);
  }
  const len = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const seen = new Set();
  const holes = [];
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    let perim = 0;
    const stack = [s];
    seen.add(s);
    while (stack.length) {
      const a = stack.pop();
      for (const b of adj.get(a)) {
        if (a < b) perim += len(a, b);
        if (!seen.has(b)) (seen.add(b), stack.push(b));
      }
    }
    holes.push(perim / diag);
  }
  holes.sort((x, y) => y - x);
  // 덩어리(삼각형이 이어진 조각)
  const parent = Int32Array.from({ length: P.length / 3 }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let t = 0; t < tris.length; t += 3) {
    const r = find(tris[t]);
    parent[find(tris[t + 1])] = r;
    parent[find(tris[t + 2])] = r;
  }
  const size = new Map();
  for (let t = 0; t < tris.length; t += 3) {
    const r = find(tris[t]);
    size.set(r, (size.get(r) || 0) + 1);
  }
  const islands = [...size.values()].sort((x, y) => y - x);
  const crumbs = islands.filter((n) => n / nT < L.ISLAND_MIN).length;

  const openRatio = open.length / Math.max(1, edges.size);
  const flipRatio = flipped / Math.max(1, edges.size);
  const bigHoles = holes.filter((h) => h >= L.HOLE_BIG).length;
  const why = [];
  if (bigHoles > L.HOLE_BIG_MAX) why.push(`큰 구멍 ${bigHoles}개 (가장 큰 둘레 = 모델 크기의 ${(holes[0] * 100).toFixed(1)}%)`);
  if (openRatio > L.OPEN_MAX) why.push(`뜯긴 모서리 ${(openRatio * 100).toFixed(2)}%`);
  if (crumbs > L.ISLAND_MAX) why.push(`떠 있는 부스러기 ${crumbs}개`);
  if (flipRatio > L.FLIP_MAX) why.push(`뒤집힌 면 경계 ${(flipRatio * 100).toFixed(2)}%`);
  if (nonManifold / Math.max(1, edges.size) > L.NONMANIFOLD_MAX) why.push(`세 면 이상 겹친 모서리 ${nonManifold}개`);
  return { ok: why.length === 0, why, tris: nT, openEdges: open.length, openRatio, holes: holes.length, bigHoles, islands: islands.length, crumbs, flipped, flipRatio, nonManifold };
}

export function checkGlb(file, limits) {
  return checkMeshes(readGlbMeshes(readFileSync(file)), limits);
}

if (process.argv[1] && basename(process.argv[1]) === 'glb_check.mjs') {
  const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!files.length) {
    console.log('사용: node tools/glb_check.mjs <a.glb> [b.glb ...] [--json]');
    process.exit(1);
  }
  let bad = 0;
  for (const f of files) {
    const r = checkGlb(f);
    if (!r.ok) bad++;
    if (process.argv.includes('--json')) console.log(JSON.stringify({ file: basename(f), ...r }));
    else console.log(`${r.ok ? 'OK    ' : 'BROKEN'} ${basename(f)}  면 ${r.tris} · 열린 모서리 ${r.openEdges}(${(r.openRatio * 100).toFixed(2)}%) · 구멍 ${r.holes}(큰 것 ${r.bigHoles}) · 덩어리 ${r.islands}(부스러기 ${r.crumbs}) · 뒤집힘 ${r.flipped} · 겹침 ${r.nonManifold}${r.ok ? '' : '  ← ' + r.why.join(', ')}`);
  }
  process.exit(bad ? 1 : 0);
}
