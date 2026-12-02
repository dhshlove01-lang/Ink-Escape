// 여러 명 판 헤드리스 시험 (2026-12-02): 로컬 PeerJS 서버 + 브라우저 컨텍스트 3개(로컬 저장소 따로 = 다른 사람).
// 방 목록은 진짜 Firebase 를 쓴다(firestore.rules 게시 필요). 시험 방 이름은 무작위라 남의 방과 안 섞인다.
//
// 준비: python3 -m http.server 8765 &   +   로컬 PeerJS 서버 (npm i peer → PeerServer({ port: 9000, path: '/' }))
// 사용: NODE_PATH=$(npm root -g) node tools/multi_smoke.cjs [스크린샷 폴더]
// 확인: ① B 가 방 목록에서 A 의 방을 보고 눌러 들어감 ② A 가 B 강퇴 → B 는 시작 화면 ③ A 가 비공개로 → 목록에 자물쇠, B 가 코드로 들어감
//       ④ A(술래)가 시작 → C 의 목록에서 게임 중(누를 수 없음) ⑤ 술래 SPAWN 누를 때 도화지·버튼 줄이 움직이지 않음 ⑥ A 가 나가면 목록에서 사라짐
const { chromium } = require('playwright');
const OUT = process.argv[2] || '/tmp';
const BASE = process.env.URL || 'http://localhost:8765/index.html?peerHost=127.0.0.1&peerPort=9000&peerPath=/';
const ROOM = 'MS' + Math.random().toString(36).slice(2, 6);
const results = [];
const ok = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail });

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  const open = async (nick) => {
    // 소프트웨어 렌더링 3개가 동시에 돌면 느려서 그래픽 '끄기'(후처리·그림자 없음)로
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 }, locale: 'ko-KR' });
    await ctx.addInitScript(() => { try { localStorage.setItem('inkEscape.gfx', 'low'); } catch {} });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(nick + ': ' + e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#name', { timeout: 90000, state: 'attached' });
    await page.waitForTimeout(1500);
    await page.fill('#name', nick);
    return page;
  };
  const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('.toast')].map((e) => e.textContent));
  const openList = async (p) => {
    await p.evaluate(() => [...document.querySelectorAll('.title-actions .btn.primary')][1].click());
    await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('.room-tools .btn')].find((b) => b.textContent.includes('⟳'))?.click());
    await p.waitForFunction(() => !document.querySelector('.room-empty') || !/…/.test(document.querySelector('.room-empty').textContent), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(800);
  };
  const rowOf = (p, name) => p.evaluate((n) => {
    const r = [...document.querySelectorAll('.room-row')].find((x) => x.querySelector('.room-name b')?.textContent === n);
    return r ? { disabled: r.disabled, lock: r.querySelector('.room-lock').textContent, state: r.querySelector('.room-state').textContent } : null;
  }, name);

  const A = await open('방장A');
  const B = await open('손님B');
  const C = await open('구경C');

  // ① A 방 만들기 → 방 이름 바꾸기
  await A.evaluate(() => [...document.querySelectorAll('.title-actions .btn.primary')][0].click());
  await A.waitForSelector('.lobby-screen', { timeout: 90000 });
  await A.fill('.room-name-input', ROOM);
  await A.press('.room-name-input', 'Enter');
  await A.waitForTimeout(2500);
  const code = await A.evaluate(() => document.querySelector('.room-code b')?.textContent);
  await openList(B);
  const r1 = await rowOf(B, ROOM);
  ok('1 B 목록에 A 방', r1 && !r1.lock, JSON.stringify(r1));
  await B.screenshot({ path: OUT + '/ms_1_list.png' });
  await B.evaluate((n) => [...document.querySelectorAll('.room-row')].find((x) => x.querySelector('.room-name b')?.textContent === n)?.click(), ROOM);
  const bIn = await B.waitForSelector('.lobby-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('1 B 목록에서 눌러 들어감', bIn);
  await A.waitForTimeout(1500);
  ok('1 A 참가자 2명', (await A.evaluate(() => document.querySelectorAll('.member').length)) === 2);

  // ② 강퇴
  await A.evaluate(() => document.querySelector('.m-kick')?.click());
  const bOut = await B.waitForSelector('.title-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('2 B 강퇴 → 시작 화면', bOut, JSON.stringify(await toasts(B)));
  await A.waitForTimeout(1000);
  ok('2 A 참가자 1명', (await A.evaluate(() => document.querySelectorAll('.member').length)) === 1);

  // ③ 비공개
  await A.check('.room-priv input');
  await A.waitForTimeout(3000);
  await openList(B);
  const r3 = await rowOf(B, ROOM);
  ok('3 목록에 자물쇠', r3 && r3.lock === '🔒', JSON.stringify(r3));
  await B.evaluate((n) => [...document.querySelectorAll('.room-row')].find((x) => x.querySelector('.room-name b')?.textContent === n)?.click(), ROOM);
  await B.waitForTimeout(300);
  await B.screenshot({ path: OUT + '/ms_3_private.png' });
  await B.fill('.room-tools .code-input', code);
  await B.evaluate(() => [...document.querySelectorAll('.room-tools .btn')].find((b) => b.textContent.trim() === '참가')?.click());
  const bIn3 = await B.waitForSelector('.lobby-screen', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('3 B 코드로 들어감', bIn3, bIn3 ? '' : JSON.stringify({ code, status: await B.evaluate(() => [...document.querySelectorAll('.room-card .title-status, .title-status')].map((e) => e.textContent)), toasts: await toasts(B) }));

  // ④ 시작 (A 술래, B READY) → C 목록에 게임 중
  await A.waitForTimeout(1500);
  await A.evaluate(() => [...document.querySelectorAll('.role-btns.role-3 .btn')][0]?.click()); // 술래
  await B.evaluate(() => document.querySelector('.ready-btn')?.click());
  await A.waitForTimeout(1500);
  await A.evaluate(() => document.querySelector('.lobby-actions .btn.primary.big')?.click());
  const aTag = await A.waitForSelector('.tagger-view', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('4 시작 — A 술래 화면', aTag);
  await A.waitForTimeout(3500);
  await openList(C);
  const r4 = await rowOf(C, ROOM);
  ok('4 C 목록에 게임 중(누를 수 없음)', r4 && r4.disabled, JSON.stringify(r4));
  await C.screenshot({ path: OUT + '/ms_4_playing.png' });

  // ⑤ SPAWN 움찔: 그림을 넣고 SPAWN → 도화지·버튼 줄 위치가 그대로인지
  const box = () => A.evaluate(() => ['.tg-desk', '.tg-spawnrow', '.tg-padwrap'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }));
  await A.evaluate(() => {
    const tv = window.__app.views.tagger;
    const p = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; p.push(Math.round(256 + Math.cos(a) * 90), Math.round(256 + Math.sin(a) * 90)); }
    tv.pad.load([{ c: 2, w: 18, p }]);
  });
  await A.waitForTimeout(400);
  const before = await box();
  await A.evaluate(() => window.__app.views.tagger.spawnBtn.click());
  await A.waitForTimeout(400);
  const after = await box();
  ok('5 SPAWN 눌러도 도화지·버튼 줄 그대로', before.join('|') === after.join('|'), before.join(' / ') + ' → ' + after.join(' / '));
  await A.screenshot({ path: OUT + '/ms_5_spawn.png' });

  // ⑥ A 나가면 목록에서 사라짐
  await A.evaluate(() => window.__app.showTitle()); // 방 나가기 → 목록에서 지움 (창을 그냥 닫으면 헤드리스에선 pagehide 가 안 와서 방이 남는다)
  await A.waitForTimeout(1500);
  await A.close();
  await C.waitForTimeout(3000);
  await C.evaluate(() => [...document.querySelectorAll('.room-tools .btn')].find((b) => b.textContent.includes('⟳'))?.click());
  await C.waitForTimeout(3000);
  ok('6 A 나간 뒤 목록에서 사라짐', !(await rowOf(C, ROOM)));

  console.log(JSON.stringify({ room: ROOM, results, errors }, null, 1));
  await browser.close();
  process.exit(results.every((r) => r.pass) && !errors.length ? 0 : 1);
})();
