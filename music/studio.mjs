import { recordings, canStream, canDownload } from './catalog.mjs';

const words = {
  play: ['Play', '播放', 'Écouter', 'Reproducir'],
  pause: ['Pause', '暂停', 'Pause', 'Pausar'],
  back: ['Back 10 seconds', '后退 10 秒', 'Reculer de 10 secondes', 'Retroceder 10 segundos'],
  forward: ['Forward 10 seconds', '前进 10 秒', 'Avancer de 10 secondes', 'Avanzar 10 segundos'],
  loop: ['Loop', '循环', 'Répéter', 'Repetir'],
  progress: ['Playback position', '播放进度', 'Position de lecture', 'Posición de reproducción'],
  lyrics: ['Lyrics', '歌词', 'Paroles', 'Letra'],
  download: ['Download recording', '下载录音', 'Télécharger l’enregistrement', 'Descargar grabación'],
  error: ['This recording could not be played.', '无法播放这段录音。', 'Impossible de lire cet enregistrement.', 'No se pudo reproducir esta grabación.'],
};
const locales = ['en', 'zh', 'fr', 'es'];
const language = () => document.documentElement.dataset.runluLanguage || 'en';
const label = (key) => words[key][locales.indexOf(language())] ?? words[key][0];
const local = (value) => value?.[language()] ?? value?.en ?? '';
const asset = (path) => new URL(path, import.meta.url).href;
const catalog = document.querySelector('#music-catalog');
let activeAudio;

function element(tag, className, parent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function renderTrack(recording) {
  const card = element('article', 'music-track', catalog);
  const cover = /^covers\/[a-z0-9-]+\.(avif|jpg|png|webp)$/i.test(recording.cover ?? '')
    ? element('img', 'music-cover', card)
    : null;
  if (cover) {
    cover.src = asset(recording.cover);
    cover.loading = 'lazy';
  }
  const title = element('h3', '', card);
  const version = recording.version ? element('p', 'music-version', card) : null;
  const description = recording.description ? element('p', 'music-description', card) : null;
  const player = element('div', 'music-player', card);
  const audio = element('audio', '', player);
  audio.preload = 'none';
  audio.src = asset(recording.audio);
  const controls = element('div', 'music-controls', player);
  const play = element('button', '', controls);
  const back = element('button', '', controls);
  const forward = element('button', '', controls);
  const loop = element('button', '', controls);
  for (const button of [play, back, forward, loop]) button.type = 'button';
  const range = element('input', 'music-progress', player);
  range.type = 'range';
  range.min = '0';
  range.step = 'any';
  const timing = element('div', 'music-timing', player);
  timing.setAttribute('aria-hidden', 'true');
  const status = element('p', 'music-status', player);
  status.setAttribute('role', 'status');
  status.hidden = true;

  const lyrics = recording.lyrics ? element('details', '', card) : null;
  const summary = lyrics ? element('summary', '', lyrics) : null;
  const lyricText = lyrics ? element('p', 'music-lyrics', lyrics) : null;
  const download = canDownload(recording) ? element('a', '', card) : null;
  if (download) {
    download.href = asset(recording.download);
    download.download = '';
  }

  function sync() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    back.disabled = forward.disabled = range.disabled = duration <= 0 || Boolean(audio.error);
    range.max = String(duration);
    range.value = String(audio.currentTime);
    timing.textContent = formatTime(audio.currentTime) + ' / ' + (duration ? formatTime(duration) : '–:––');
    range.setAttribute('aria-valuetext', timing.textContent);
    play.textContent = label(audio.paused ? 'play' : 'pause');
    loop.setAttribute('aria-pressed', String(audio.loop));
  }

  function translate() {
    title.textContent = local(recording.title);
    if (cover) cover.alt = local(recording.coverAlt);
    if (version) version.textContent = local(recording.version);
    if (description) description.textContent = local(recording.description);
    if (summary) summary.textContent = label('lyrics');
    if (lyricText) {
      lyricText.lang = language() !== 'en' && recording.lyrics[language()] ? document.documentElement.lang : (recording.lyricsLanguage || 'en');
      lyricText.textContent = local(recording.lyrics);
    }
    if (download) download.textContent = label('download');
    back.textContent = label('back');
    forward.textContent = label('forward');
    loop.textContent = label('loop');
    range.setAttribute('aria-label', label('progress'));
    status.textContent = label('error');
    sync();
  }

  function seek(seconds) {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
      sync();
    }
  }

  play.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    status.hidden = true;
    if (audio.error) audio.load();
    activeAudio?.pause();
    activeAudio = audio;
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') status.hidden = false;
    }
  });
  back.addEventListener('click', () => seek(audio.currentTime - 10));
  forward.addEventListener('click', () => seek(audio.currentTime + 10));
  loop.addEventListener('click', () => {
    audio.loop = !audio.loop;
    sync();
  });
  range.addEventListener('input', () => seek(Number(range.value)));
  for (const event of ['play', 'pause', 'ended', 'loadedmetadata', 'durationchange', 'timeupdate', 'emptied']) {
    audio.addEventListener(event, sync);
  }
  audio.addEventListener('error', () => {
    status.hidden = false;
    sync();
  });
  window.addEventListener('runlu:languagechange', translate);
  translate();
}

const published = recordings.filter(canStream);
for (const recording of published) renderTrack(recording);
document.querySelector('#music-empty').hidden = published.length > 0;
