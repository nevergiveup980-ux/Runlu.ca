import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { games, languages, words } from './catalog.mjs';

const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'webkit';
const origin = process.env.PREVIEW_ORIGIN || 'https://127.0.0.1:3448/';
const url = path => new URL(path, origin).href;
const browser = await { chromium, webkit }[engine].launch();
const tls = { ignoreHTTPSErrors: process.env.LOCAL_SELF_SIGNED === '1' };

try {
  for (const [profile, options] of [['desktop', {}], ['iPhone 13', devices['iPhone 13']]]) {
    const context = await browser.newContext({ ...options, ...tls });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url(''));
    assert.equal(await page.locator('a[href="play/"][data-en="RUNLU PLAY"]').count(), 3);
    assert.equal(await page.locator('a[href="heritage-games/"]').count(), 0);
    await page.locator('[data-runlu-language-select]').first().selectOption('fr');
    await page.locator('#pick-pinch-preview a[href="play/"]').click();
    await page.waitForURL(url('play/'));
    const locale = page.locator('[data-runlu-language-select]');
    assert.equal(await locale.inputValue(), 'fr');
    assert.equal(await page.locator('.game-card').count(), games.length);
    assert.equal(await page.locator('.game-thumbnail').count(), games.length);
    await page.locator('.game-thumbnail').evaluateAll(images => Promise.all(images.map(image => {
      image.loading = 'eager';
      return image.decode();
    })));
    for (const [i, lang] of languages.entries()) {
      await locale.selectOption(lang);
      assert.equal(await page.locator('h1').textContent(), words.name[i]);
      assert.equal(await page.locator('.play-motto').textContent(), words.philosophy[i]);
      assert.deepEqual(await page.locator('.play-categories a').allTextContents(),
        ['heritage', 'original', 'brain', 'cards', 'lab'].map(key => words[key][i]));
      for (const game of games) {
        const card = page.locator('#' + game.id);
        assert.equal(await card.locator('.game-status span').first().textContent(), words[game.status][i]);
        assert.deepEqual(await card.locator('.game-actions a').allTextContents(), game.links.map(([label]) => words[label][i]));
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.reload();
    assert.equal(await locale.inputValue(), 'es');
    for (const game of games) {
      const links = page.locator('#' + game.id + ' .game-actions a');
      for (const [i, [, href]] of game.links.entries()) {
        assert.equal(await links.nth(i).getAttribute('href'), href);
        if (!href.startsWith('https://')) {
          assert.equal((await context.request.get(new URL(href, url('play/')).href)).status(), 200);
        }
      }
    }
    for (const href of ['../heritage-games/', '../lab.html', '../leave-a-note.html']) {
      assert.equal((await context.request.get(new URL(href, url('play/')).href)).status(), 200);
    }
    await page.locator('#herd .primary-action').click();
    await page.waitForURL(url('heritage-games/herd.html'));
    assert.equal(await locale.inputValue(), 'es');
    await page.locator('.back').click();
    await page.waitForURL(url('heritage-games/index.html'));
    await page.locator('.back').click();
    await page.waitForURL(url('play/'));
    assert.equal(await locale.inputValue(), 'es');
    for (const id of ['runlu-twist', 'runlu-shift']) {
      await page.goto(url('digital.html#' + id));
      assert.equal(await page.locator('#' + id).count(), 1);
      assert.equal(await page.locator('#runlu-shift a[href="play/"]').count(), 1);
    }
    const retained = await page.goto(url('play/index.html#feedback-title'));
    assert.equal(retained.status(), 200);
    await page.locator('.play-return').click();
    await page.waitForURL(url(''));
    assert.deepEqual(errors, []);
    await context.close();
    console.log('PASS', engine, profile, games.length, 'localized game cards, thumbnails, links, legacy anchors and return routes');
  }
} finally {
  await browser.close();
}
