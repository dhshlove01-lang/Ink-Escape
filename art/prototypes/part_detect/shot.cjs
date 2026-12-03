const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 });
await p.goto('file://' + __dirname + '/mock.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
const h = await p.evaluate(() => document.body.scrollHeight); await p.setViewportSize({ width: 1400, height: h });
await p.screenshot({ path: __dirname + '/../../reference/part_preview_mock.png' }); await b.close(); })();
