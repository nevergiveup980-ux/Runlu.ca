const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const base = process.env.RUNLU_TEST_URL || 'http://127.0.0.1:3000';
const screenshots = process.env.RUNLU_MUSIC_SCREENSHOTS;

function silentTestWav() {
  const sampleRate = 8000;
  const bytes = 30 * sampleRate * 2;
  const wav = Buffer.alloc(44 + bytes);
  wav.write('RIFF');
  wav.writeUInt32LE(36 + bytes, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(bytes, 40);
  return wav;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
    const errors = [];
    const musicRequests = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', (route) => {
      if (route.request().url().startsWith(base + '/')) return route.continue();
      return route.abort();
    });
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/music/')) musicRequests.push(request);
    });
    await page.goto(base + '/');
    await page.locator('.desktop-nav .nav-group-toggle').filter({ hasText: 'Explore' }).click();
    await page.locator('.desktop-nav a[href="music/"]').click();
    assert.equal(new URL(page.url()).pathname, '/music/');
    await page.locator('.music-track').first().waitFor();
    assert.equal(await page.locator('.music-track').count(), 6);
    assert.equal(await page.locator('a[download]').count(), 6);
    assert.equal(await page.locator('#music-empty').isHidden(), true);
    await page.locator('.music-action').click();
    assert.equal(new URL(page.url()).hash, '#works');
    assert.equal(new URL(page.url()).pathname, '/music/');

    const language = page.locator('[data-runlu-language-select]');
    const headings = {
      zh: ['zh-CN', '原创音乐'],
      fr: ['fr', 'Musique originale'],
      es: ['es', 'Música original'],
      en: ['en', 'Original music'],
    };
    for (const [code, [htmlLang, heading]] of Object.entries(headings)) {
      await language.selectOption(code);
      assert.equal(await page.locator('html').getAttribute('lang'), htmlLang);
      assert.equal(await page.locator('#works-title').textContent(), heading);
    }

    await page.goto(base + '/music/');
    assert.equal(await language.inputValue(), 'en');
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (screenshots) await page.screenshot({ path: screenshots + '/desktop.jpg', fullPage: true, type: 'jpeg' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + '/');
    await page.locator('#menuButton').click();
    await page.locator('#mobileMenu a[href="music/"]').waitFor();
    await Promise.all([
      page.waitForURL(base + '/music/'),
      page.locator('#mobileMenu a[href="music/"]').click(),
    ]);
    await page.locator('[data-runlu-language-bound="true"]').first().waitFor();
    await language.selectOption('zh');
    await page.reload();
    await page.waitForFunction(() => document.documentElement.lang === 'zh-CN');
    assert.equal(await language.inputValue(), 'zh');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (screenshots) await page.screenshot({ path: screenshots + '/mobile.jpg', fullPage: true, type: 'jpeg' });

    assert(musicRequests.every((request) => request.method() === 'GET'));
    assert(!musicRequests.some((request) => request.resourceType() === 'media'));
    assert.deepEqual(errors, []);

    const release = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await release.goto(base + '/music/');
    const releasedTracks = release.locator('.music-track');
    await releasedTracks.first().waitFor();
    assert.equal(await releasedTracks.count(), 6);
    assert.equal(await release.locator('.music-cover').count(), 6);
    assert.equal(await release.locator('.music-lyrics[lang="zh-CN"]').count(), 3);
    assert.equal(await release.locator('.music-lyrics[lang="en"]').count(), 2);
    assert.equal(await release.locator('.music-work').count(), 5);
    assert.equal(await release.locator('.music-featured-link').count(), 2);
    for (const track of await releasedTracks.all()) {
      if (await track.isHidden()) {
        await release.getByLabel('Recording version').selectOption('beyond-city-lights-v3-c-en');
      }
      await track.getByRole('button', { name: 'Play', exact: true }).click();
      await track.getByRole('button', { name: 'Pause', exact: true }).waitFor();
      await track.locator('audio').evaluate((audio) => new Promise((resolve, reject) => {
        if (audio.currentTime > 0) return resolve();
        const timeout = setTimeout(() => reject(new Error('Playback did not advance')), 5000);
        audio.addEventListener('timeupdate', () => { clearTimeout(timeout); resolve(); }, { once: true });
      }));
      await track.getByRole('button', { name: 'Pause', exact: true }).click();
      const link = track.getByRole('link', { name: 'Download recording' });
      const [download] = await Promise.all([release.waitForEvent('download'), link.click()]);
      const filename = new URL(await link.getAttribute('href')).pathname.split('/').pop();
      assert.equal(download.suggestedFilename(), filename);
      assert.deepEqual(readFileSync(await download.path()), readFileSync('music/recordings/' + filename));
    }
    const stage = release.locator('#music-now');
    const mini = release.locator('#music-mini');
    const canvas = stage.locator('canvas');
    await mini.getByRole('button', { name: 'Next track' }).click();
    await stage.getByRole('heading', { name: 'Follow the Morning Light' }).waitFor();
    await mini.getByRole('button', { name: 'Pause', exact: true }).waitFor();
    await release.waitForFunction(() => {
      const context = document.querySelector('#music-now canvas').getContext('2d');
      return context.getImageData(10, 70, 480, 1).data.some((value) => value > 0);
    });
    const picture = await canvas.evaluate((node) => node.toDataURL());
    await release.waitForFunction((old) => document.querySelector('#music-now canvas').toDataURL() !== old, picture);
    await release.emulateMedia({ reducedMotion: 'reduce' });
    await stage.locator('[data-control="motion"][aria-pressed="false"]').waitFor();
    const still = await canvas.evaluate((node) => node.toDataURL());
    await mini.getByRole('button', { name: 'Pause', exact: true }).click();
    assert.equal(await canvas.evaluate((node) => node.toDataURL()), still);
    await mini.getByRole('link', { name: 'Open player · Follow the Morning Light' }).click();
    assert.equal(new URL(release.url()).hash, '#music-now');
    if (screenshots) {
      await release.emulateMedia({ reducedMotion: 'no-preference' });
      await stage.locator('[data-control="motion"][aria-pressed="true"]').waitFor();
      await stage.evaluate((node) => node.scrollIntoView({ behavior: 'instant' }));
      await release.screenshot({ path: screenshots + '/player-mobile.jpg', type: 'jpeg' });
      await release.setViewportSize({ width: 1440, height: 1050 });
      await stage.evaluate((node) => node.scrollIntoView({ behavior: 'instant' }));
      await release.screenshot({ path: screenshots + '/player-desktop.jpg', type: 'jpeg' });
    }
    await release.setViewportSize({ width: 390, height: 844 });
    await release.locator('.music-featured-link').first().click();
    await release.locator('#music-return').waitFor();
    assert.equal(new URL(release.url()).searchParams.get('work'), 'follow-the-morning-light');
    assert.equal(await release.locator('.music-work:visible').count(), 1);
    assert.equal(await release.locator('#music-featured').isHidden(), true);
    await release.locator('#music-return').click();
    await release.locator('.music-featured-link').first().waitFor();
    await release.getByRole('link', { name: 'Beyond the City Lights', exact: true }).click();
    await release.locator('#music-return').waitFor();
    assert.equal(await release.locator('.music-work:visible').count(), 1);
    await release.getByLabel('Recording version').selectOption('beyond-city-lights-v3-c-en');
    assert.equal(new URL(release.url()).searchParams.get('version'), 'beyond-city-lights-v3-c-en');
    await release.reload();
    await release.getByLabel('Recording version').waitFor();
    assert.equal(await release.getByLabel('Recording version').inputValue(), 'beyond-city-lights-v3-c-en');
    assert.match(await release.locator('.music-track:visible [download]').getAttribute('href'), /v3-c-en\.mp3$/);
    await release.locator('#music-now [data-control="play"]').click();
    await release.locator('#music-mini').waitFor();
    await release.getByLabel('Recording version').selectOption('beyond-city-lights-v3-b');
    await release.waitForFunction(() => {
      const audio = document.querySelector('.music-work:not([hidden]) .music-track:not([hidden]) audio');
      return audio?.src.endsWith('v3-b.mp3') && !audio.paused && audio.currentTime > 0;
    });
    await release.locator('#music-mini a').click();
    assert.equal(new URL(release.url()).searchParams.get('version'), 'beyond-city-lights-v3-b');
    assert.equal(new URL(release.url()).hash, '#music-now');
    if (screenshots) {
      await release.screenshot({ path: screenshots + '/work-detail-mobile.jpg', fullPage: true, type: 'jpeg' });
    }
    await release.close();

    // Synthetic silence exists only in this browser interception. No media files are written.
    const fixture = {
      title: { en: 'Browser test fixture' }, version: { en: 'Test version' },
      description: { en: 'Test description' }, lyrics: { en: 'Test lyrics' },
      audio: 'recordings/test.wav', streamingApproved: true,
      cover: 'covers/test.jpg', coverAlt: { en: 'Fixture cover' },
    };
    const recordings = [
      fixture,
      { ...fixture, title: { en: 'Approved download fixture' }, download: 'recordings/test-download.wav', downloadApproved: true },
      { ...fixture, title: { en: 'Private fixture' }, streamingApproved: false, downloadApproved: true },
      { ...fixture, title: { en: 'Broken audio fixture' }, audio: 'recordings/missing.wav' },
    ];
    const source = readFileSync(require.resolve('../music/catalog.mjs'), 'utf8');
    await page.route(/\/music\/catalog\.mjs(?:\?|$)/, (route) => route.fulfill({
      contentType: 'text/javascript',
      body: source.replace(/export const recordings = \[.*?\n\];/s, 'export const recordings = ' + JSON.stringify(recordings) + ';'),
    }));
    const wav = silentTestWav();
    await page.route('**/recordings/test.wav', (route) => {
      const match = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '');
      if (!match) return route.fulfill({ contentType: 'audio/wav', body: wav });
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), wav.length - 1) : wav.length - 1;
      return route.fulfill({
        status: 206,
        contentType: 'audio/wav',
        headers: { 'Content-Range': `bytes ${start}-${end}/${wav.length}`, 'Accept-Ranges': 'bytes' },
        body: wav.subarray(start, end + 1),
      });
    });
    await page.route('**/recordings/test-download.wav', (route) => route.fulfill({
      contentType: 'audio/wav',
      headers: { 'Content-Disposition': 'attachment; filename="test-download.wav"' },
      body: wav,
    }));
    await page.route('**/covers/test.jpg', (route) => route.fulfill({
      path: 'assets/runlu_twilight_2026-10-17.jpg', contentType: 'image/jpeg',
    }));
    await page.goto(base + '/music/');
    await language.selectOption('en');
    const tracks = page.locator('.music-track');
    assert.equal(await tracks.count(), 3);
    assert.equal(await page.locator('a[download]').count(), 1);
    const first = tracks.first();
    assert.equal(await first.getByRole('img', { name: 'Fixture cover' }).count(), 1);
    assert.equal(await first.locator('h3').textContent(), 'Browser test fixture');
    assert.equal(await first.locator('.music-description').textContent(), 'Test description');
    await first.getByText('Lyrics', { exact: true }).click();
    assert.equal(await first.locator('.music-lyrics').textContent(), 'Test lyrics');
    await first.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('audio').currentTime > 0);
    await first.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('audio').paused);
    const progress = first.getByRole('slider');
    await progress.fill('12');
    const seekedTo = (seconds) => page.waitForFunction((expected) => {
      const audio = document.querySelector('audio');
      return !audio.seeking && Math.abs(audio.currentTime - expected) < 0.1;
    }, seconds, { timeout: 5000 });
    await seekedTo(12);
    await first.getByRole('button', { name: 'Forward 10 seconds' }).click();
    await seekedTo(22);
    await first.getByRole('button', { name: 'Back 10 seconds' }).click();
    await seekedTo(12);
    const loop = first.getByRole('button', { name: 'Loop' });
    const playFromEnd = async () => {
      await progress.fill('29.8');
      await seekedTo(29.8);
      await first.getByRole('button', { name: 'Play', exact: true }).click();
    };
    const restarted = () => page.waitForFunction(() => {
      const audio = document.querySelector('audio');
      return !audio.paused && audio.currentTime < 3;
    });
    await loop.click();
    assert.equal(await loop.getAttribute('aria-pressed'), 'true');
    await playFromEnd();
    await restarted();

    await first.getByRole('button', { name: 'Pause', exact: true }).click();
    await loop.click();
    assert.equal(await loop.getAttribute('aria-pressed'), 'false');
    await playFromEnd();
    await page.waitForFunction(() => document.querySelector('audio').ended);
    await loop.click();
    await restarted();
    await language.selectOption('fr');
    await first.getByRole('button', { name: 'Pause', exact: true }).waitFor();
    const second = tracks.nth(1);
    await second.getByRole('button', { name: 'Écouter', exact: true }).click();
    await page.waitForFunction(() => {
      const [first, second] = document.querySelectorAll('audio');
      return first.paused && !second.paused && second.currentTime > 0;
    });
    const download = page.waitForEvent('download');
    await second.getByRole('link', { name: 'Télécharger l’enregistrement' }).click();
    const downloaded = await download;
    assert.equal(downloaded.suggestedFilename(), 'test-download.wav');
    await tracks.nth(2).getByRole('button', { name: 'Écouter', exact: true }).click();
    await tracks.nth(2).getByText('Impossible de lire cet enregistrement.').waitFor();
    assert.deepEqual(errors, []);
    console.log('Music Studio browser checks passed (desktop, mobile, 4 locales, playback, loop, download, withheld tracks, error).');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
