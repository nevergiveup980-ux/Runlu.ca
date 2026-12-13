const assert = require('node:assert/strict');
const { webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage(devices['iPhone 13']);
    await page.goto(process.env.RHG_URL || 'http://127.0.0.1:8765/');
    await page.getByRole('link', { name: /B4.*A4/ }).tap();
    const point = n => page.locator('#board [data-i="' + n + '"]');
    const color = n => point(n).getAttribute('aria-label');
    assert.match(await page.locator('#lesson').innerText(), /^9 \/ 11/);
    assert.match(await color(5), /Red$/);
    await point(16).locator('.hit').tap();
    await point(15).locator('.hit').tap();
    assert.match(await color(5), /Blue$/);
    assert.match(await color(24), /Red$/);
    await page.locator('#teach').tap();
    assert.equal(await page.locator('#lesson').isVisible(), false);
    await page.reload();
    assert.match(await page.locator('#lesson').innerText(), /^9 \/ 11/);
    console.log('PASS iPhone WebKit LAN entry, B4 → A4 turns A2 blue, other red survives, and exit/reload');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
