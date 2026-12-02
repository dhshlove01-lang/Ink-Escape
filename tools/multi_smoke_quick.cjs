// 2명만 빠르게 (2026-12-02): 비공개방 코드로 들어가기 → 강퇴 → 강퇴 뒤 다시 들어가기. 준비는 multi_smoke.cjs 와 같음 (로컬 PeerJS 서버 :9000 + http.server :8765)
const { chromium } = require('playwright');
const BASE = 'http://localhost:8765/index.html?peerHost=127.0.0.1&peerPort=9000&peerPath=/';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (nick) => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 650 }, locale: 'ko-KR' });
    await ctx.addInitScript(() => { try { localStorage.setItem('inkEscape.gfx', 'low'); } catch {} });
    const p = await ctx.newPage(); p.on('dialog', (d) => d.accept());
    await p.goto(BASE); await p.waitForSelector('#name', { timeout: 90000, state: 'attached' }); await p.fill('#name', nick); return p;
  };
  const A = await open('A'), B = await open('B');
  const T0 = Date.now(); const ts = () => ((Date.now() - T0) / 1000).toFixed(1) + 's';
  await A.evaluate(() => [...document.querySelectorAll('.title-actions .btn.primary')][0].click());
  await A.waitForSelector('.lobby-screen', { timeout: 90000 });
  await A.check('.room-priv input');
  const code = await A.evaluate(() => document.querySelector('.room-code b').textContent);
  console.log(ts(), 'A lobby, private, code', code);
  await B.evaluate(() => [...document.querySelectorAll('.title-actions .btn.primary')][1].click());
  await B.waitForTimeout(800);
  await B.fill('.room-tools .code-input', code);
  await B.evaluate(() => [...document.querySelectorAll('.room-tools .btn')].find((b) => b.textContent.trim() === '참가').click());
  const ok1 = await B.waitForSelector('.lobby-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  console.log(ts(), 'B joined by code:', ok1, await B.evaluate(() => [...document.querySelectorAll('.title-status')].map((e) => e.textContent).join('|')));
  await A.waitForTimeout(2000);
  await A.evaluate(() => document.querySelector('.m-kick')?.click());
  const ok2 = await B.waitForSelector('.title-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  console.log(ts(), 'B kicked to title:', ok2, 'A members', await A.evaluate(() => document.querySelectorAll('.member').length));
  // 강퇴 뒤 다시 코드로
  await B.waitForTimeout(1500);
  await B.evaluate(() => [...document.querySelectorAll('.title-actions .btn.primary')][1].click());
  await B.waitForTimeout(800);
  await B.fill('.room-tools .code-input', code);
  await B.evaluate(() => [...document.querySelectorAll('.room-tools .btn')].find((b) => b.textContent.trim() === '참가').click());
  const ok3 = await B.waitForSelector('.lobby-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  console.log(ts(), 'B rejoined after kick:', ok3, await B.evaluate(() => [...document.querySelectorAll('.title-status')].map((e) => e.textContent).join('|')));
  await A.evaluate(() => window.__app.showTitle()); // 방 나가기 → 목록에서 지움
  await A.waitForTimeout(1500);
  await browser.close();
})();
