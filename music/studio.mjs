import { recordings, canStream, canDownload } from './catalog.mjs?v=works-1';

import { createSpectrum } from './visual-player.mjs';

const words = {
  version: ['Recording version', '录音版本', 'Version de l’enregistrement', 'Versión de la grabación'],
  previous: ['Previous track', '上一首', 'Morceau précédent', 'Pista anterior'],
  next: ['Next track', '下一首', 'Morceau suivant', 'Pista siguiente'],
  motion: ['Motion', '动感画面', 'Animation', 'Animación'],
  open: ['Open player', '打开播放器', 'Ouvrir le lecteur', 'Abrir reproductor'],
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
let active;
let hasPlayed = false;
const tracks = [];
const works = new Map();
const params = new URLSearchParams(location.search);
const featuredIds = ['follow-the-morning-light', 'pass-the-good-on'];
let detail;

function workUrl(work, track) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('work', work.id);
  if (track && work.tracks.length > 1) url.searchParams.set('version', track.id);
  return url;
}

function showVersion(track) {
  const { work } = track;
  if (work.current === track) return;
  work.current = track;
  for (const item of work.tracks) item.card.hidden = item !== track;
  if (work.picker) work.picker.value = track.id;
  if (detail === work) {
    const url = workUrl(work, track);
    url.hash = location.hash;
    history.replaceState(null, '', url);
  }
}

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

const stage = document.querySelector('#music-now');
const mini = document.querySelector('#music-mini');
const stageCover = stage.querySelector('img');
const stageTitle = stage.querySelector('h3');
const stageVersion = stage.querySelector('.music-version');
const stageRange = stage.querySelector('input');
const stageTime = stage.querySelector('.music-timing');
const stageStatus = stage.querySelector('.music-status');
const stagePlay = stage.querySelector('[data-control="play"]');
const miniPlay = mini.querySelector('[data-control="play"]');
const miniOpen = mini.querySelector('a');
const motion = stage.querySelector('[data-control="motion"]');
const spectrum = createSpectrum(stage.querySelector('canvas'), motion);

function syncStage() {
  if (!active) return;
  const { audio, recording, cover, status } = active;
  if (cover && stageCover.src !== cover.src) stageCover.src = cover.src;
  if (!cover) stageCover.removeAttribute('src');
  stageCover.hidden = !cover;
  stageTitle.textContent = local(recording.title);
  stageVersion.textContent = local(recording.version);
  miniOpen.textContent = stageTitle.textContent;
  if (detail) {
    const url = workUrl(detail, active);
    url.hash = '#music-now';
    miniOpen.href = url;
  }
  miniOpen.setAttribute('aria-label', label('open') + ' · ' + stageTitle.textContent);
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  stageRange.max = String(duration);
  stageRange.value = String(audio.currentTime);
  stageRange.disabled = duration <= 0 || Boolean(audio.error);
  stageTime.textContent = formatTime(audio.currentTime) + ' / ' + (duration ? formatTime(duration) : '–:––');
  stageRange.setAttribute('aria-valuetext', stageTime.textContent);
  stagePlay.textContent = miniPlay.textContent = label(audio.paused ? 'play' : 'pause');
  stageStatus.hidden = status.hidden;
  mini.hidden = !hasPlayed;
}

function select(track) {
  if (active === track) return;
  active?.audio.pause();
  active = track;
  showVersion(track);
  const mood = track.recording.audio.split('/').pop();
  stage.dataset.scene = mood === 'follow-the-morning-light.mp3' ? 'morning'
    : mood === 'pass-the-good-on.mp3' ? 'brass' : 'evening';
  spectrum.select(track);
  syncStage();
}

function move(offset) {
  if (!active) return;
  const queue = detail?.tracks ?? tracks;
  if (queue.length < 2) return;
  const next = (queue.indexOf(active) + offset + queue.length) % queue.length;
  queue[next].toggle();
}

function translateStage() {
  for (const button of document.querySelectorAll('#music-now button[data-control], #music-mini button[data-control]')) {
    button.textContent = label(button.dataset.control);
  }
  stageRange.setAttribute('aria-label', label('progress'));
  stageStatus.textContent = label('error');
  syncStage();
}

stagePlay.addEventListener('click', () => active?.toggle());
miniPlay.addEventListener('click', () => active?.toggle());
stage.querySelector('[data-control="previous"]').addEventListener('click', () => move(-1));
stage.querySelector('[data-control="next"]').addEventListener('click', () => move(1));
mini.querySelector('[data-control="next"]').addEventListener('click', () => move(1));
stageRange.addEventListener('input', () => active?.seek(Number(stageRange.value)));
window.addEventListener('runlu:languagechange', translateStage);

function renderTrack(recording, index) {
  const id = recording.audio.split('/').pop().replace(/\.[^.]+$/, '');
  const workId = recording.workId ?? ('recording-' + index);
  if (!works.has(workId)) {
    const section = element('section', 'music-work', catalog);
    section.dataset.work = workId;
    works.set(workId, { id: workId, section, tracks: [] });
  }
  const work = works.get(workId);
  const card = element('article', 'music-track', work.section);
  const cover = /^covers\/[a-z0-9-]+\.(avif|jpg|png|webp)$/i.test(recording.cover ?? '')
    ? element('img', 'music-cover', card)
    : null;
  if (cover) {
    cover.src = asset(recording.cover);
    cover.loading = 'lazy';
  }
  const heading = element('h3', '', card);
  const title = recording.workId ? element('a', 'music-work-link', heading) : heading;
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

  let repeat = false;
  const track = {
    id, work, card, title, audio, cover, recording, status, toggle, seek,
    spectrum: asset(recording.audio.replace(/^recordings\//, 'visuals/').replace(/\.[^.]+$/, '.bin')),
  };
  tracks.push(track);
  work.tracks.push(track);

  function sync() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    back.disabled = forward.disabled = range.disabled = duration <= 0 || Boolean(audio.error);
    range.max = String(duration);
    range.value = String(audio.currentTime);
    timing.textContent = formatTime(audio.currentTime) + ' / ' + (duration ? formatTime(duration) : '–:––');
    range.setAttribute('aria-valuetext', timing.textContent);
    play.textContent = label(audio.paused ? 'play' : 'pause');
    loop.setAttribute('aria-pressed', String(repeat));
    if (active === track) syncStage();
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

  async function start() {
    status.hidden = true;
    if (audio.error) audio.load();
    select(track);
    if (audio.ended) seek(0);
    syncStage();
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') status.hidden = false;
      sync();
    }
  }
  function toggle() {
    if (audio.paused) return start();
    audio.pause();
  }

  play.addEventListener('click', toggle);
  // Handle the end explicitly instead of relying on the browser's native loop.
  audio.addEventListener('ended', () => {
    if (active === track && repeat && audio.ended) start();
  });
  audio.addEventListener('playing', () => {
    if (active !== track) return;
    hasPlayed = true;
    syncStage();
    spectrum.load();
  });
  for (const event of ['pause', 'ended', 'seeked']) {
    audio.addEventListener(event, () => {
      if (active === track) spectrum.refresh();
    });
  }
  back.addEventListener('click', () => seek(audio.currentTime - 10));
  forward.addEventListener('click', () => seek(audio.currentTime + 10));
  loop.addEventListener('click', () => {
    repeat = !repeat;
    sync();
    if (repeat && active === track && audio.ended) start();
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
published.forEach(renderTrack);
document.querySelector('#music-empty').hidden = published.length > 0;

detail = works.get(params.get('work'));
for (const work of works.values()) {
  for (const track of work.tracks) {
    if (track.title instanceof HTMLAnchorElement) {
      if (detail) track.title.removeAttribute('href');
      else track.title.href = workUrl(work, track);
    }
  }
  if (work.tracks.length > 1) {
    const labelNode = element('label', 'music-version-picker', work.section);
    const caption = element('span', '', labelNode);
    work.picker = element('select', '', labelNode);
    if (work === detail) {
      stageVersion.after(labelNode);
      stageVersion.hidden = true;
    } else {
      work.section.prepend(labelNode);
    }
    const options = work.tracks.map((track) => {
      const option = element('option', '', work.picker);
      option.value = track.id;
      return option;
    });
    function translatePicker() {
      caption.textContent = label('version');
      options.forEach((option, index) => { option.textContent = local(work.tracks[index].recording.version); });
    }
    work.picker.addEventListener('change', () => {
      const next = work.tracks.find((track) => track.id === work.picker.value);
      if (!next) return;
      if (!active?.audio.paused && active?.work === work) next.toggle();
      else select(next);
    });
    window.addEventListener('runlu:languagechange', translatePicker);
    translatePicker();
  }
  if (detail && work !== detail) work.section.hidden = true;
  const selected = work === detail && work.tracks.find((track) => track.id === params.get('version'));
  showVersion(selected || work.tracks[0]);
}

const featured = document.querySelector('#music-featured');
if (!detail) {
  for (const id of featuredIds) {
    const work = works.get(id);
    if (!work) continue;
    const track = work.tracks[0];
    const link = element('a', 'music-featured-link', featured.querySelector('.music-featured-grid'));
    link.href = workUrl(work);
    if (track.cover) {
      const image = element('img', '', link);
      image.src = track.cover.src;
      image.alt = '';
    }
    const body = element('div', '', link);
    const title = element('h3', '', body);
    const summary = element('p', '', body);
    function translateFeature() {
      title.textContent = local(track.recording.title);
      summary.textContent = local(track.recording.description);
    }
    window.addEventListener('runlu:languagechange', translateFeature);
    translateFeature();
    featured.hidden = false;
  }
} else {
  document.body.classList.add('music-work-detail');
  const workTitle = detail.tracks[0].recording.title;
  const heading = document.querySelector('#works-title');
  for (const locale of locales) heading.dataset[locale] = workTitle[locale] ?? workTitle.en;
  heading.textContent = local(workTitle);
  const translateDocumentTitle = () => { document.title = local(workTitle) + ' · RUNLU MUSIC STUDIO'; };
  window.addEventListener('runlu:languagechange', translateDocumentTitle);
  translateDocumentTitle();
  document.querySelector('#music-return').hidden = false;
  if (detail.tracks.length === 1) {
    for (const button of document.querySelectorAll('[data-control="previous"], [data-control="next"]')) button.hidden = true;
  }
}

if (tracks.length) {
  stage.hidden = false;
  select(detail?.current ?? tracks[0]);
  translateStage();
}
