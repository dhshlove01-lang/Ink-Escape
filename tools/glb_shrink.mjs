// GLB 줄이기 (2026-11-30, Python 없는 Windows PC 용 — tools/glb_shrink.py 와 같은 일).
// 메시는 그대로 두고: ① 텍스처 PNG → JPEG(가로·세로 최대 --max) ② TANGENT(접선) 칸 빼기 — three.js 는 없어도 노멀맵을 그린다.
// JPEG 변환은 Windows 기본 이미지 기능(PowerShell + WPF)을 쓴다. Windows 가 아니면 텍스처는 그대로 두고 접선만 뺀다.
//
//   node tools/glb_shrink.mjs <입력.glb> <출력.glb> [--max 1024] [--quality 85] [--keep-tangent]

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [src, dst] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--keep-tangent'));
if (!src || !dst) {
  console.log('사용: node tools/glb_shrink.mjs <입력.glb> <출력.glb> [--max 1024] [--quality 85] [--keep-tangent]');
  process.exit(1);
}
const MAX = Number(opt('--max', 1024));
const QUALITY = Number(opt('--quality', 85));
const KEEP_TANGENT = args.includes('--keep-tangent');

// ── 읽기 ──
const buf = readFileSync(src);
if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB 가 아님');
const jLen = buf.readUInt32LE(12);
const j = JSON.parse(buf.subarray(20, 20 + jLen).toString('utf8'));
const binStart = 20 + jLen + 8;
const bin = buf.subarray(binStart, binStart + buf.readUInt32LE(20 + jLen));
const viewBytes = (bv) => bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);

// ── 접선 빼기 ──
const dropViews = new Set();
if (!KEEP_TANGENT) {
  for (const m of j.meshes || []) {
    for (const p of m.primitives) {
      if (p.attributes.TANGENT == null) continue;
      const acc = j.accessors[p.attributes.TANGENT];
      if (acc.bufferView != null) dropViews.add(acc.bufferView);
      delete acc.bufferView; // 아무도 안 쓰는 접근자로 남김 (로더가 읽지 않는다)
      delete acc.byteOffset;
      delete p.attributes.TANGENT;
    }
  }
  // 다른 곳이 같은 bufferView 를 쓰면 지우지 않는다
  for (const a of j.accessors) if (a.bufferView != null) dropViews.delete(a.bufferView);
}

const newBytes = new Map(); // bufferView 번호 → 새 바이트

// ── 꼭짓점 번호 4바이트 → 2바이트 (꼭짓점이 65536 개 미만이면) ──
const viewUsers = new Map();
for (const a of j.accessors) if (a.bufferView != null) viewUsers.set(a.bufferView, (viewUsers.get(a.bufferView) || 0) + 1);
for (const m of j.meshes || []) {
  for (const p of m.primitives) {
    const acc = p.indices != null ? j.accessors[p.indices] : null;
    if (!acc || acc.componentType !== 5125 || acc.bufferView == null || viewUsers.get(acc.bufferView) !== 1) continue;
    const bv = j.bufferViews[acc.bufferView];
    const src32 = viewBytes(bv).subarray(acc.byteOffset || 0);
    const u32 = new Uint32Array(src32.buffer.slice(src32.byteOffset, src32.byteOffset + acc.count * 4));
    if (u32.some((v) => v > 65535)) continue;
    newBytes.set(acc.bufferView, Buffer.from(Uint16Array.from(u32).buffer));
    acc.componentType = 5123;
    delete acc.byteOffset;
  }
}

// ── 텍스처 → JPEG ──
const win = process.platform === 'win32';
if (win && j.images?.length) {
  const dir = mkdtempSync(join(tmpdir(), 'glbshrink-'));
  const jobs = [];
  j.images.forEach((im, i) => {
    if (im.bufferView == null) return;
    const inF = join(dir, `${i}.img`), outF = join(dir, `${i}.jpg`);
    writeFileSync(inF, viewBytes(j.bufferViews[im.bufferView]));
    jobs.push({ i, inF, outF });
  });
  const ps = `
Add-Type -AssemblyName PresentationCore, WindowsBase
foreach ($p in $args) {
  $a = $p.Split('|'); $fs = [IO.File]::OpenRead($a[0])
  $f = [Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'PreservePixelFormat', 'OnLoad').Frames[0]; $fs.Close()
  $s = [Math]::Min(1.0, ${MAX} / [Math]::Max($f.PixelWidth, $f.PixelHeight))
  $img = if ($s -lt 1) { New-Object Windows.Media.Imaging.TransformedBitmap $f, (New-Object Windows.Media.ScaleTransform $s, $s) } else { $f }
  $img = New-Object Windows.Media.Imaging.FormatConvertedBitmap $img, ([Windows.Media.PixelFormats]::Bgr24), $null, 0
  $e = New-Object Windows.Media.Imaging.JpegBitmapEncoder; $e.QualityLevel = ${QUALITY}
  $e.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($img)); $o = [IO.File]::Create($a[1]); $e.Save($o); $o.Close()
}`;
  const script = join(dir, 'conv.ps1');
  writeFileSync(script, '﻿' + ps, 'utf8');
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...jobs.map((x) => `${x.inF}|${x.outF}`)], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('JPEG 변환 실패: ' + r.stderr);
  for (const { i, outF } of jobs) {
    const im = j.images[i];
    newBytes.set(im.bufferView, readFileSync(outF));
    im.mimeType = 'image/jpeg';
  }
  rmSync(dir, { recursive: true, force: true });
} else if (!win) console.log('Windows 가 아니라 텍스처는 그대로 둔다');

// ── 다시 묶기 (bufferView 번호 다시 매기기, 4바이트 정렬) ──
const parts = [];
const remap = new Map();
let off = 0;
j.bufferViews.forEach((bv, i) => {
  if (dropViews.has(i)) return;
  const bytes = newBytes.get(i) || viewBytes(bv);
  const pad = (4 - (off % 4)) % 4;
  if (pad) parts.push(Buffer.alloc(pad)), (off += pad);
  remap.set(i, remap.size);
  parts.push(bytes);
  Object.assign(bv, { buffer: 0, byteOffset: off, byteLength: bytes.length });
  off += bytes.length;
});
j.bufferViews = j.bufferViews.filter((_, i) => !dropViews.has(i));
for (const a of j.accessors) if (a.bufferView != null) a.bufferView = remap.get(a.bufferView);
for (const im of j.images || []) if (im.bufferView != null) im.bufferView = remap.get(im.bufferView);
const pad = (4 - (off % 4)) % 4;
if (pad) parts.push(Buffer.alloc(pad)), (off += pad);
j.buffers = [{ byteLength: off }];

let json = Buffer.from(JSON.stringify(j), 'utf8');
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const binOut = Buffer.concat(parts);
const head = Buffer.alloc(12);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + 8 + json.length + 8 + binOut.length, 8);
const chunk = (len, type) => {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(len, 0);
  b.writeUInt32LE(type, 4);
  return b;
};
const out = Buffer.concat([head, chunk(json.length, 0x4e4f534a), json, chunk(binOut.length, 0x004e4942), binOut]);
writeFileSync(dst, out);
console.log(`${src} ${Math.round(buf.length / 1024)}KB → ${dst} ${Math.round(out.length / 1024)}KB`);
