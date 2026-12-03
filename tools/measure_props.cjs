// 소품 부딪힘 모양 재기 (2026-12-03 — maps.js 의 SOLID 표를 만든 도구).
// 맵마다 solid 가 있는 소품 종류를 하나씩 빈 장면에 ry=0 으로 놓고, 몸 높이(바닥 0.05 ~ 키 1.6m)에 걸치는 모델 자취를 소품 좌표로 잰다.
//   box = [x 최소, x 최대, z 최소, z 최대] (상자 hx·hz 후보), rad = 가장 먼 점, sec = 22.5° 방향마다 가장 먼 거리(0 = +x, 반시계 → 원인지 네모인지 판단)
// 쓰는 법: python3 -m http.server 8765 & 후  NODE_PATH=$(npm root -g) node tools/measure_props.cjs  → 표 출력 (파일은 안 씀)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await page.addInitScript(() => { try { localStorage.setItem('inkEscape.gfx', 'low'); } catch {} });
  await page.goto(process.env.URL || 'http://localhost:8765/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app, null, { timeout: 60000 });
  const out = await page.evaluate(async () => {
    const root = new URL('.', document.querySelector('script[type=module]').src).href;
    const { buildMapProps } = await import(root + 'client/render/PalaceBuilder.js');
    const { createMap } = await import(root + 'shared/map/maps.js');
    const { themeFor } = await import(root + 'config/themes.js');
    const THREE = await import('three');
    const res = {};
    for (const id of ['palace', 'maze', 'artroom']) {
      const map = createMap(id);
      const seen = new Map();
      for (const p of map.props) if (p.solid && !seen.has(p.kind)) seen.set(p.kind, p);
      const list = [...seen.values()].map((p, i) => ({ ...p, x: i * 40, z: 0, ry: 0 }));
      const scene = new THREE.Scene();
      buildMapProps(scene, { ...map, props: list }, themeFor(id));
      await new Promise((r) => setTimeout(r, 15000));
      const v = new THREE.Vector3();
      res[id] = list.map((p) => {
        const top = scene.children.find((o) => Math.abs(o.position.x - p.x) < 1e-4 && Math.abs(o.position.z) < 1e-4 && o.isGroup);
        if (!top) return { kind: p.kind, solid: p.solid, model: false };
        top.updateWorldMatrix(true, true);
        const base = p.y || 0;
        const sec = new Array(16).fill(0); let n = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, rad = 0, maxY = -Infinity;
        const lo = Math.max(0.05, p.under ?? 0); // 밑으로 지나가는 소품은 그 위만 의미 — 여기선 다리 쪽을 따로 보지 않음
        top.traverse((o) => {
          const pos = o.isMesh && o.geometry?.attributes.position; if (!pos) return;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            maxY = Math.max(maxY, v.y);
            if (v.y < 0.05 || v.y > 1.6) continue;
            const lx = v.x - p.x, lz = v.z;
            minX = Math.min(minX, lx); maxX = Math.max(maxX, lx); minZ = Math.min(minZ, lz); maxZ = Math.max(maxZ, lz);
            rad = Math.max(rad, Math.hypot(lx, lz)); n++; const k = ((Math.round(Math.atan2(lz, lx) / (Math.PI / 8)) % 16) + 16) % 16; sec[k] = Math.max(sec[k], Math.hypot(lx, lz));
          }
        });
        const f = (x) => +x.toFixed(2);
        return { kind: p.kind, solid: p.solid, h: p.h, tall: !!p.tall, under: p.under, ramp: !!p.ramp, y: p.y, n, box: n ? [minX, maxX, minZ, maxZ].map(f) : null, rad: f(rad), maxY: f(maxY), sec: sec.map(f) };
      });
    }
    return res;
  });
  for (const [id, list] of Object.entries(out)) for (const r of list) console.log(id.padEnd(8), r.kind.padEnd(12), JSON.stringify(r.solid).padEnd(22), r.model === false ? 'NO MODEL' : `sec ${r.sec?.join(' ')}\n           box x[${r.box?.[0]},${r.box?.[1]}] z[${r.box?.[2]},${r.box?.[3]}] rad ${r.rad} top ${r.maxY} n ${r.n}`);
  await browser.close();
})();
