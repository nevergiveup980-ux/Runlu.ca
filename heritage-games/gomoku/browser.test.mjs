import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { answers, lessons } from './lessons.mjs';
import { copy, lessonPrompts, locales } from './language.mjs';
import { point, size } from './board.mjs';

const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'webkit';
const origin = process.env.PREVIEW_ORIGIN || 'https://127.0.0.1:3450/';
const url = path => new URL(path, origin).href;
const gameUrl = 'heritage-games/gomoku/';
const tls = { ignoreHTTPSErrors: process.env.LOCAL_SELF_SIGNED === '1' };
const browser = await { chromium, webkit }[engine].launch();
const css = {
  stones: '#marks .stone', undo: '#undo', reset: '#reset', mode: '#mode',
  side: '#side', level: '#level', status: '#status', lesson: '#lessonToggle',
};

async function go(page, pagePath) {
  const response = await page.goto(url(pagePath));
  assert.equal(response.status(), 200);
}

async function hit(page, x, y, touch) {
  await page.locator('#board').scrollIntoViewIfNeeded();
  const bounds = await page.locator('#board').boundingBox();
  const screenX = bounds.x + bounds.width * x / size;
  const screenY = bounds.y + bounds.height * y / size;
  if (touch) await page.touchscreen.tap(screenX, screenY);
  else await page.mouse.click(screenX, screenY);
}

const stone = (page, i) => page.locator(`.stone[data-point="${i}"]`);
const tap = (page, i, touch) => hit(page, ...point(i), touch);

async function boardCount(page, total) {
  await page.waitForFunction(expected => document.querySelectorAll('#marks .stone').length === expected, total, { timeout: 10000 });
}

const profiles = [['desktop', {}, false], ['iPhone 13', devices['iPhone 13'], true]];
try {
  for (const [profile, options, touch] of profiles) {
    const context = await browser.newContext({ ...options, ...tls });
    const page = await context.newPage();
    const errors = [];
    const advanced = [];
    page.on('pageerror', error => errors.push(error.message));
    await go(page, 'play/');
    await page.locator('[data-runlu-language-select]').selectOption('fr');
    assert.equal(await page.locator('.game-card').count(), 8);
    const thumbnail = page.locator('#gomoku img');
    await thumbnail.scrollIntoViewIfNeeded();
    assert.equal(await thumbnail.evaluate(async img => {
      img.loading = 'eager';
      await img.decode();
      return img.naturalWidth > 0;
    }), true);
    await page.locator('#gomoku a').click();
    await page.waitForURL(url(gameUrl));
    assert.equal(await page.locator('#lang').inputValue(), 'fr');
    await page.locator('.top a[href="../"]').click();
    await page.waitForURL(url('heritage-games/'));
    await page.locator('#menu a[href="gomoku/"]').click();
    await page.waitForURL(url(gameUrl));
    await page.selectOption('#lang', 'en');
    await page.selectOption(css.mode, 'duel');

    await hit(page, 3, 3, touch);
    assert.equal(await page.locator(css.stones).count(), 0);
    await page.check('#showCoordinates');
    assert.equal(await page.locator('#coordinates text').count(), 30);
    assert.equal(await page.locator('#coordinates').isVisible(), true);
    await page.check('#confirm');
    await page.locator('#board').evaluate(el => { el.style.transform = 'scale(.88)'; });
    await tap(page, 14, touch);
    assert.equal(await page.locator('#picked').textContent(), 'O1');
    assert.equal(await page.locator(css.stones).count(), 0);
    await page.locator('#cancel').click();
    await tap(page, 210, touch);
    assert.equal(await page.locator('#picked').textContent(), 'A15');
    await page.locator('#place').click();
    assert.equal(await stone(page, 210).getAttribute('class'), 'stone black');
    assert.equal(await page.locator('.last').getAttribute('data-point'), '210');
    await page.locator('#board').evaluate(el => { el.style.transform = ''; });
    await page.uncheck('#confirm');
    await page.locator(css.undo).click();
    assert.equal(await page.locator(css.stones).count(), 0);
    if (touch) {
      await page.setViewportSize({ width: 844, height: 390 });
      await tap(page, 224, true);
      assert.equal(await stone(page, 224).count(), 1);
      await page.setViewportSize(devices['iPhone 13'].viewport);
      await page.locator(css.reset).click();
    }
    for (const i of [0,15,1,16,2,17,3,18,4]) await tap(page, i, touch);
    assert.equal(await page.locator('.stone.won').count(), 5);
    assert.equal(await page.locator('.last').getAttribute('data-point'), '4');
    for (const [i, locale] of [...locales.entries(), [0, 'en']]) {
      await page.selectOption('#lang', locale);
      assert.equal(await page.locator(css.status).textContent(), copy.blackWin[i]);
      assert.equal(await page.locator('#motto').textContent(), copy.motto[i]);
      assert.deepEqual(await page.locator('.philosophy p span').allTextContents(),
        [copy.philosophy1[i], copy.philosophy2[i]]);
      assert.equal(await page.locator(css.stones).count(), 9);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.locator(css.reset).click();
    await tap(page, 64, touch);

    await page.locator(css.lesson).click();
    for (const [i, lesson] of lessons.entries()) {
      await page.selectOption('#lessonSelect', String(i));
      await tap(page, 0, touch);
      assert.equal(await page.locator('#lessonFeedback').textContent(), copy.wrong[0]);
      await page.locator('#hint').click();
      const answer = answers(lesson)[0];
      assert.equal(await page.locator(`.hint[data-point="${answer}"]`).count(), 1);
      await tap(page, answer, touch);
      for (const [langIndex, lang] of locales.entries()) {
        await page.selectOption('#lang', lang);
        assert.equal(await page.locator('#lessonFeedback').textContent(), copy.correct[langIndex]);
        assert.equal(await page.locator('#lessonPrompt').textContent(), lessonPrompts[i][langIndex]);
        assert.equal(await page.locator('#lessonSelect').inputValue(), String(i));
        assert.equal(await page.locator('.last').getAttribute('data-point'), String(answer));
      }
      await page.selectOption('#lang', 'en');
      if (i === 0) {
        await page.locator('#nextLesson').click();
        assert.equal(await page.locator('#lessonSelect').inputValue(), '1');
      }
    }
    await page.locator('#retry').click();
    assert.equal(await page.locator('.last').count(), 0);
    await page.locator(css.lesson).click();
    assert.equal(await stone(page, 64).count(), 1);

    await page.selectOption(css.mode, 'ai');
    await page.selectOption(css.level, '3');
    await page.selectOption(css.side, '2');
    assert.equal(await page.locator(css.status).textContent(), copy.thinking[0]);
    await boardCount(page, 1);
    assert.equal(await stone(page, 112).getAttribute('class'), 'stone black');
    for (const move of [96, 100, 111]) {
      if (await stone(page, move).count()) continue;
      const start = performance.now();
      const previous = await page.locator(css.stones).count();
      await tap(page, move, touch);
      await boardCount(page, previous + 2);
      advanced.push(Math.round(performance.now() - start));
    }
    await page.selectOption('#lang', 'zh');
    assert.equal(await page.locator(css.side).inputValue(), '2');
    assert.equal(await page.locator(css.level).inputValue(), '3');
    await page.locator(css.undo).click();
    assert.equal(await page.locator(css.status).textContent(), copy.whiteTurn[1]);
    await page.locator('.top a[href="../../play/"]').click();
    await page.waitForURL(url('play/'));
    assert.equal(await page.locator('[data-runlu-language-select]').inputValue(), 'zh');
    assert.deepEqual(errors, []);
    console.log(engine, profile, 'PASS; Advanced UI round trips (ms):', advanced.join(','));
    await context.close();
  }

  // A controlled worker can deliver a late callback even after terminate().
  // The main-thread request identity must reject it.
  const stale = await browser.newPage(tls);
  await stale.addInitScript(() => {
    window.workers = [];
    window.Worker = class {
      constructor() { window.workers.push(this); }
      postMessage() {}
      terminate() { this.terminated = true; }
    };
  });
  await go(stale, gameUrl);
  for (const action of [css.reset, css.undo, css.lesson]) {
    const index = await stale.evaluate(() => window.workers.length);
    await tap(stale, 0, false);
    await stale.waitForFunction(count => window.workers.length > count, index);
    assert.equal(await stale.locator(css.status).textContent(), copy.thinking[0]);
    await tap(stale, 1, false);
    assert.equal(await stale.locator(css.stones).count(), 1);
    await stale.locator(action).click();
    const expected = await stale.locator(css.stones).count();
    await stale.evaluate(old => {
      const worker = window.workers[old];
      if (!worker.terminated) throw Error('Stale AI worker is still active');
      worker.onmessage({ data: 112 });
    }, index);
    assert.equal(await stale.locator(css.stones).count(), expected);
    if (action === css.lesson) {
      await stale.locator(css.lesson).click();
      assert.equal(await stone(stale, 0).count(), 1);
      await stale.locator(css.reset).click();
    }
  }
  await stale.close();

  const tactical = await browser.newPage(tls);
  await go(tactical, gameUrl);
  const solutions = await tactical.evaluate(async () => {
    const worker = new Worker('ai.js');
    try {
      const solve = (board, side, level) => new Promise((resolve, reject) => {
        worker.onmessage = event => resolve(event.data);
        worker.onerror = reject;
        worker.postMessage({ board, side, level });
      });
      const board = Array(225).fill(0);
      for (const i of [109, 110, 112, 113]) board[i] = 1;
      const results = [];
      for (const level of [1, 2, 3]) {
        results.push(await solve(board, 1, level), await solve(board, 2, level));
      }
      return results;
    } finally {
      worker.terminate();
    }
  });
  assert.deepEqual(solutions, Array(6).fill(111));
  console.log(engine, 'PASS stale worker cancellation, thinking input guard, native Worker wins/blocks at all three levels');
  await tactical.close();
} finally {
  await browser.close();
}
