// GLB 면 수 줄이기 (2026-12-05 맵 다듬기 ① — 여러 개 놓이는 소품이 하나에 1만 삼각형이라 궁전 한 화면 160만).
// 텍스처(UV)는 그대로 두고 meshoptimizer 로 모양만 줄인다. 원본은 art/models/_full/<이름>.glb 에 옮겨 두고(처음 한 번),
// 늘 그 원본에서 다시 줄인다 → 비율을 바꿔 여러 번 돌려도 화질이 계속 깎이지 않는다.
//
// 이 저장소엔 node_modules 가 없다 → 임시 폴더에 받아서 NODE_PATH 로:
//   mkdir /tmp/gt && cd /tmp/gt && npm init -y && npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
//   NODE_PATH=/tmp/gt/node_modules node tools/glb_simplify.mjs prop_barrel 0.25 prop_crate 0.2 ...
// 이름·비율 표는 HANDOFF 작업 기록 '맵 다듬기 ①'.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(join(process.env.NODE_PATH || '.', 'x.js'));
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { weld, simplify, prune, dedup } = require('@gltf-transform/functions');
const { MeshoptSimplifier } = require('meshoptimizer');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.length < 2 || args.length % 2) {
  console.log('사용: node tools/glb_simplify.mjs <이름> <남길 비율 0~1>[@허용 오차] [<이름> <비율> ...]   예: palace_pillar 0.35  arch_pillar_ornate 0.4@0.02');
  process.exit(1);
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const tris = (doc) => doc.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);

for (let i = 0; i < args.length; i += 2) {
  const name = args[i];
  const [ratio, error = 0.01] = args[i + 1].split('@').map(Number);
  const out = join(ROOT, 'assets/models', name + '.glb');
  const full = join(ROOT, 'art/models/_full', name + '.glb');
  if (!existsSync(full)) { mkdirSync(dirname(full), { recursive: true }); copyFileSync(out, full); }
  const doc = await io.read(full);
  const before = tris(doc);
  // error(기본 0.01) = 모델 크기의 1% 까지 모양이 바뀌어도 됨 — 비율까지 못 줄이면 @0.02 처럼 올린다
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }), dedup(), prune());
  await io.write(out, doc);
  console.log(name.padEnd(22), String(Math.round(before)).padStart(6), '→', String(Math.round(tris(doc))).padStart(6));
}
