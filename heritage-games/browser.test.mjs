import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lessons, threeMoveLessons } from './tutorial.mjs';
import { threeMoveComeback } from './three-move-record.mjs';
import { copy, locales, translate } from './language.mjs';

for (const entry of [...Object.values(copy), ...[...Object.values(lessons).flat(), ...threeMoveLessons].flatMap(step => [step.text, step.title, step.feedback].filter(Boolean))]) {
  assert.equal(entry.length, locales.length);
  assert(entry.every(value => typeof value === 'string' && value.trim()));
}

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
const repetition = [[3,0],[2,3],[0,2],[3,0],[2,3],[0,2]];

try {
  for (const [profile, device, input] of profiles) {
    const context = await browser.newContext({ ...device, ...tls });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url('../'));
    assert.equal(await page.locator('a[href="play/"][data-fr="Jeux RUNLU"]').count(), 3);
    await page.goto(url('../play/'));
    await page.locator('[data-runlu-language-select]').selectOption('fr');
    await page.locator('.collection-link[href="../heritage-games/"]')[input]();
    await page.waitForURL(url('./'));
    assert.equal(await page.locator('#lang').inputValue(), 'fr');
    assert.equal(await page.locator('.thumbnail').count(), 3);
    for (const lang of locales) {
      await page.selectOption('#lang', lang);
      const t = id => translate(lang, copy[id]);
      assert.equal(await page.locator('#series-philosophy-title').textContent(), t('philosophy'));
      assert.deepEqual(await page.locator('.series-philosophy p').allTextContents(),
        ['philosophyLasting', 'philosophyPractice', 'philosophyWelcome'].map(t));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.selectOption('#lang', 'fr');
    assert.equal(await page.locator('.comeback-message').textContent(), copy.comebackLead[2]);
    await page.locator('.back')[input]();
    await page.waitForURL(url('../play/'));
    assert.equal(await page.locator('[data-runlu-language-select]').inputValue(), 'fr');
    const response = await page.goto(url('index.html'));
    await page.selectOption('#lang', 'en');
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#menu .tile').count(), 3);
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
      assert.deepEqual(await page.locator('#mode option').allTextContents(), ['Two players', 'Vs computer']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (id === 'herd') {
        await act('.comeback-links a[href="#board"]');
        await page.waitForURL(url('herd.html#board'));
        assert.equal(await page.locator('#board').isVisible(), true);
        await act('.comeback-links a[href="comeback.html"]');
        await page.waitForURL(url('comeback.html'));
        assert.equal(await page.locator('.replay-milestones figure').count(), 3);
        await act('.replay-details:first-of-type summary');
        assert.equal(await page.locator('.replay-details:first-of-type tbody tr').count(), 99);
        assert.deepEqual(await page.locator('.replay-details:first-of-type tbody tr').last().locator('td').allTextContents(),
          ['Blue', 'E3→F2', '9 : 1']);
        assert.equal(await page.locator('.replay-details').nth(1).locator('tbody tr').count(), threeMoveComeback.length);
        for (const lang of locales) {
          await page.selectOption('#lang', lang);
          const t = key => translate(lang, copy[key]);
          assert.equal(await page.locator('h1').textContent(), t('replay'));
          assert.equal(await page.locator('.replay-details:first-of-type tbody tr').last().locator('td').first().textContent(), t('blue'));
          assert.deepEqual(await page.locator('figcaption').allTextContents(),
            ['replayCounter', 'replayReverse', 'replayWin'].map(t));
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        }
        await page.reload();
        assert.equal(await page.locator('#lang').inputValue(), 'es');
        await act('.back');
        await page.waitForURL(url('herd.html'));
        assert.equal(await page.locator('#lang').inputValue(), 'es');
        await page.selectOption('#lang', 'en');
        const measure = await page.locator('#pen').evaluate(pen => {
          const point = index => pen.parentNode.querySelector('[data-i="' + index + '"] .hit');
          const y = index => Number(point(index).getAttribute('cy'));
          const bounds = pen.getBBox();
          return [bounds.y + bounds.height / 2, (y(4) + y(24)) / 2, bounds.x, Number(point(14).getAttribute('cx'))];
        });
        assert.deepEqual(measure, [160,160,234,234]);
        assert.match(await page.locator('#note').textContent(), /Experimental reconstruction/);
      }
      await play(firstMove);
      for (const lang of locales) {
        await page.selectOption('#lang', lang);
        const t = key => translate(lang, copy[key]);
        const htmlLang = lang === 'zh' ? 'zh-CN' : lang;
        assert.equal(await page.locator('html').getAttribute('lang'), htmlLang);
        assert.equal(await page.title(), t(id));
        assert.equal(await page.locator('#mode option[value="ai"]').textContent(), t('ai'));
        assert.equal(await page.locator('#level option[value="master"]').textContent(), t('master'));
        assert.equal(await page.locator('#rules').textContent(), t(id + 'Rules'));
        assert.equal(await page.locator('#note').textContent(), t('experimental'));
        if (id === 'herd') {
          assert.equal(await page.locator('#comeback-title').textContent(), t('comebackLead'));
          assert.deepEqual(await page.locator('.comeback p').allTextContents(),
            ['comebackOdds', 'comebackTurn', 'comebackClose'].map(t));
        }
        assert.equal(await page.locator('#undo').textContent(), t('undo'));
        assert.equal(await page.locator('#status').textContent(), t('redTurn') + ' · ' +
          (id === 'block' ? '2 : 2' : '5 : 5') + ' · ' + t('moves') + ' 1');
        assert.equal(await page.locator('#board').getAttribute('aria-label'), t('board'));
        assert.equal(await point(firstMove[1]).locator('..').getAttribute('aria-label'),
          t('point') + ' ' + (firstMove[1] + 1) + ' · ' + t('blue'));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      await page.selectOption('#lang', 'en');
      await act('#teach');
      const course = id === 'herd' ? [...lessons.herd, ...threeMoveLessons] : lessons.block;
      for (const [i, lesson] of course.entries()) {
        assert.match(await page.locator('#lesson').textContent(), new RegExp('^' + (i + 1) + ' / ' + course.length));
        for (const lang of locales) {
          await page.selectOption('#lang', lang);
          const title = lesson.title ? translate(lang, lesson.title) + ' · ' : '';
          assert.equal(await page.locator('#lesson').textContent(),
            (i + 1) + ' / ' + course.length + ' · ' + title + translate(lang, lesson.text));
        }
        await page.selectOption('#lang', 'en');
        await point(lesson.m[1])[input]();
        assert.match(await page.locator('#lesson').textContent(), /highlighted points/);
        if (id === 'herd' && i === 4) {
          for (const lang of locales) {
            await page.selectOption('#lang', lang);
            assert.ok((await page.locator('#status').textContent()).startsWith(translate(lang, copy.redRelief)));
          }
          await page.selectOption('#lang', 'en');
        }
        await play(lesson.m);
        if (id === 'herd' && i === 8) assert.match(await point(5).locator('..').getAttribute('aria-label'), /Blue$/);
        if (id === 'herd' && i === 6) {
          assert.match(await page.locator('#status').textContent(), /3 : 7/);
          assert.equal(await page.locator('#chase').isVisible(), false);
        }
        if (id === 'herd' && i === 7) {
          assert.match(await page.locator('#status').textContent(), /1 : 9/);
          assert.equal(await page.locator('#chase').textContent(), copy.redChase[0]);
        }
        for (const lang of locales) {
          await page.selectOption('#lang', lang);
          assert.equal(await page.locator('#nextLesson').isVisible(), true);
          assert.ok((await page.locator('#lesson').textContent()).endsWith(translate(lang, lesson.feedback || copy.correct)));
          if (id === 'herd' && i === 3) {
            assert.ok((await page.locator('#status').textContent()).startsWith(translate(lang, copy.blueWins)));
          }
        }
        await page.selectOption('#lang', 'en');
        await act('#nextLesson');
      }
      assert.match(await page.locator('#status').textContent(), /Red.*Moves 1$/);
      await act('#undo');
      assert.match(await page.locator('#status').textContent(), /Moves 0$/);
      if (id === 'block') {
        for (const move of winMoves) await play(move);
        for (const lang of locales) {
          await page.selectOption('#lang', lang);
          assert.ok((await page.locator('#status').textContent()).startsWith(translate(lang, copy.redWins)));
        }
        await page.selectOption('#lang', 'en');
        await act('#reset');
        await play(firstMove);
        for (const move of [...repetition, ...repetition]) await play(move);
        for (const lang of locales) {
          await page.selectOption('#lang', lang);
          assert.ok((await page.locator('#status').textContent()).startsWith(translate(lang, copy.draw)));
        }
        await page.selectOption('#lang', 'en');
        await act('#reset');
      }
      await page.selectOption('#mode', 'ai');
      for (const level of ['easy', 'normal', 'master']) {
        await page.selectOption('#level', level);
        await page.selectOption('#lang', 'es');
        assert.equal(await page.locator('#level').inputValue(), level);
        assert.equal(await page.locator('#mode').inputValue(), 'ai');
        await page.selectOption('#lang', 'en');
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
      await page.selectOption('#lang', 'es');
      await page.reload();
      assert.equal(await page.locator('#lang').inputValue(), 'es');
      await act('.back');
      await page.waitForURL(url('index.html'));
      assert.equal(await page.locator('#lang').inputValue(), 'es');
      assert.equal(await page.locator('#menu .tile').first().textContent(), copy.free[3]);
      await page.selectOption('#lang', 'en');
    }
    await context.close();
  }

  const noJs = await browser.newContext({ javaScriptEnabled: false, ...tls });
  const page = await noJs.newPage();
  for (const [id, count] of [['block', 5], ['herd', 29]]) {
    await page.goto(url(id + '.html'));
    assert.equal(await page.locator('#boot').isVisible(), true);
    assert.equal(await page.locator('#board [data-i]').count(), count);
    assert.deepEqual(await page.locator('#mode option').allTextContents(), ['Two players', 'Vs computer']);
    assert.equal(await page.locator('#reset').isDisabled(), true);
  }
  await noJs.close();

  const failure = await browser.newPage(tls);
  await failure.addInitScript(() => {
    localStorage.setItem('runlu_site_language', 'fr');
    window.DOMParser = undefined;
  });
  await failure.goto(url('herd.html'));
  assert.equal(await failure.locator('#boot').textContent(), copy.failed[2]);
  assert.equal(await failure.locator('#boot').isVisible(), true);
  assert.equal(await failure.locator('#board [data-i]').count(), 29);
  assert.equal(await failure.locator('#reset').isDisabled(), true);
  await failure.close();

  if (process.env.LOCAL_GAME_DIR) {
    const file = await browser.newPage();
    for (const id of ['block', 'herd']) {
      await file.goto(new URL(id + '.html', process.env.LOCAL_GAME_DIR).href);
      assert.equal(await file.locator('#boot').isVisible(), false);
      await file.selectOption('#lang', 'es');
      assert.equal(await file.locator('html').getAttribute('lang'), 'es');
    }
    await file.close();
    console.log('PASS', engine, 'standalone file:// initialization');
  }
  console.log('PASS', engine, 'script-disabled fallback and injected initialization error');
} finally {
  await browser.close();
}
