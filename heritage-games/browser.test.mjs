import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lessons } from './tutorial.mjs';

const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PREVIEW_URL || 'https://127.0.0.1:3443/heritage-games/';
const url = file => new URL(file, base).href;
const engine = process.env.BROWSER_ENGINE || 'webkit';
const browser = await { chromium, webkit }[engine].launch();
const tls = { ignoreHTTPSErrors: process.env.LOCAL_SELF_SIGNED === '1' };
const profiles = [
  ['desktop', {}, 'click'],
  ['iPhone 13 emulation', devices['iPhone 13'], 'tap'],
];
const winMoves = [[0,2],[3,0],[2,3],[0,2],[3,0],[4,3]];

try {
  for (const [profile, device, input] of profiles) {
    const context = await browser.newContext({ ...device, ...tls });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(url('index.html'));
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#menu .tile').count(), 2);
    for (const [id, count, firstMove] of [['block', 5, [0,2]], ['herd', 29, [0,5]]]) {
      const point = i => page.locator('[data-i="' + i + '"] .hit');
      const act = (selector) => page.locator(selector)[input]();
      const play = async ([from, to]) => {
        await point(from)[input]();
        assert.equal(await point(to).locator('..').getAttribute('data-legal'), 'true');
        await point(to)[input]();
      };
      await page.locator('#menu .tile[href="' + id + '.html"]')[input]();
      await page.waitForURL(url(id + '.html'));
      assert.equal(await page.locator('#boot').isVisible(), false);
      assert.equal(await page.locator('#board [data-i]').count(), count);
      assert.equal(await page.locator('#level option').count(), 3);
      assert.deepEqual(await page.locator('#mode option').allTextContents(), ['双人', '人机']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (id === 'herd') {
        const measure = await page.locator('#pen').evaluate(pen => {
          const point = index => pen.parentNode.querySelector('[data-i="' + index + '"] .hit');
          const y = index => Number(point(index).getAttribute('cy'));
          const bounds = pen.getBBox();
          return [bounds.y + bounds.height / 2, (y(4) + y(24)) / 2, bounds.x, Number(point(14).getAttribute('cx'))];
        });
        assert.deepEqual(measure, [160,160,234,234]);
        assert.match(await page.locator('#note').textContent(), /实验复原/);
      }
      await play(firstMove);
      assert.match(await page.locator('#status').textContent(), /红方.*步数 1$/);
      await act('#lang');
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.match(await page.locator('#status').textContent(), /Red.*Moves 1$/);
      await act('#teach');
      for (const [i, lesson] of lessons[id].entries()) {
        assert.match(await page.locator('#lesson').textContent(), new RegExp('^' + (i + 1) + ' / ' + lessons[id].length));
        await point(lesson.m[1])[input]();
        assert.match(await page.locator('#lesson').textContent(), /highlighted points/);
        await play(lesson.m);
        assert.match(await page.locator('#lesson').textContent(), /Correct/);
        if (id === 'herd' && i === 3) assert.match(await page.locator('#status').textContent(), /Blue wins/);
        await act('#nextLesson');
      }
      assert.match(await page.locator('#status').textContent(), /Red.*Moves 1$/);
      await act('#undo');
      assert.match(await page.locator('#status').textContent(), /Moves 0$/);
      if (id === 'block') {
        for (const move of winMoves) await play(move);
        assert.match(await page.locator('#status').textContent(), /Red wins/);
        await act('#reset');
      }
      await page.selectOption('#mode', 'ai');
      for (const level of ['easy', 'normal', 'master']) {
        await page.selectOption('#level', level);
        await play(firstMove);
        await page.waitForFunction(() => /Moves 2$/.test(document.getElementById('status').textContent));
        await act('#undo');
        assert.match(await page.locator('#status').textContent(), /Blue.*Moves 0$/);
      }
      await play(firstMove);
      await act('#reset');
      await page.waitForTimeout(150);
      assert.match(await page.locator('#status').textContent(), /Blue.*Moves 0$/);
      assert.deepEqual(errors, []);
      console.log('PASS', engine, profile, id, 'menu, board, local play, guidance, language, tutorial, AI levels, undo and restart');
      await page.goto(url('index.html'));
    }
    await context.close();
  }

  const noJs = await browser.newContext({ javaScriptEnabled: false, ...tls });
  const page = await noJs.newPage();
  for (const [id, count] of [['block', 5], ['herd', 29]]) {
    await page.goto(url(id + '.html'));
    assert.equal(await page.locator('#boot').isVisible(), true);
    assert.equal(await page.locator('#board [data-i]').count(), count);
    assert.deepEqual(await page.locator('#mode option').allTextContents(), ['双人', '人机']);
    assert.equal(await page.locator('#reset').isDisabled(), true);
  }
  await noJs.close();

  const failure = await browser.newPage(tls);
  await failure.addInitScript(() => { window.DOMParser = undefined; });
  await failure.goto(url('herd.html'));
  assert.match(await failure.locator('#boot').textContent(), /初始化失败/);
  assert.equal(await failure.locator('#boot').isVisible(), true);
  assert.equal(await failure.locator('#board [data-i]').count(), 29);
  assert.equal(await failure.locator('#reset').isDisabled(), true);
  await failure.close();

  if (process.env.LOCAL_GAME_DIR) {
    const file = await browser.newPage();
    for (const id of ['block', 'herd']) {
      await file.goto(new URL(id + '.html', process.env.LOCAL_GAME_DIR).href);
      assert.equal(await file.locator('#boot').isVisible(), false);
      await file.locator('#lang').click();
      assert.equal(await file.locator('html').getAttribute('lang'), 'en');
    }
    await file.close();
    console.log('PASS', engine, 'standalone file:// initialization');
  }
  console.log('PASS', engine, 'script-disabled fallback and injected initialization error');
} finally {
  await browser.close();
}
