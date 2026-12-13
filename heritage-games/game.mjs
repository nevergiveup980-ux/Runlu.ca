import { lessons, threeMoveLessons } from './tutorial.mjs';
import { blockStart, herdStart, moves, apply, choose, outcome, actor, herdTurn, herdChaser, HERD_THREE } from './rhg006.mjs';
import { boardMarkup } from './board.mjs';
import { copy, locales, translate } from './language.mjs';

const siteLanguage = window.RUNLULanguage;
const selectLanguage = document.getElementById('lang');
const preferenceKey = siteLanguage ? siteLanguage.key : 'runlu_site_language';

function storedLanguage() {
  if (siteLanguage) return siteLanguage.get();
  try {
    return localStorage.getItem(preferenceKey);
  } catch {
    return null;
  }
}

let language = storedLanguage();
if (!locales.includes(language)) language = 'en';
const text = id => translate(language, copy[id]);

function useFallbackLocale() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : language;
  selectLanguage.value = language;
  selectLanguage.setAttribute('aria-label', translate(language, [
    'Choose site language', '选择网站语言', 'Choisir la langue du site', 'Elegir el idioma del sitio',
  ]));
  document.querySelectorAll('[data-en]').forEach(element => {
    element.textContent = element.dataset[language];
  });
}


function init() {
  const herd = document.body.dataset.game === 'herd';
  const start = herd ? () => herdStart(HERD_THREE) : blockStart;
  const course = herd ? [...lessons.herd, ...threeMoveLessons] : lessons.block;
  const el = id => document.getElementById(id);
  const board = el('board');
  let history = [start()];
  let selected = -1;
  let timer;
  let lesson = -1;
  let complete = false;
  let wrongPoint = false;
  let saved;

  const current = () => history[history.length - 1];
  const ai = () => lesson < 0 && el('mode').value === 'ai' && actor(current(), herd) === 2;
  const result = () => outcome(history, herd);

  function loadLesson(index) {
    clearTimeout(timer);
    lesson = index;
    complete = false;
    wrongPoint = false;
    // apply() always returns a new board, so the fixture can be reused.
    history = [course[index].s];
    selected = -1;
    render();
  }

  function toggleLesson() {
    if (lesson < 0) {
      saved = history;
      loadLesson(0);
      return;
    }
    lesson = -1;
    history = saved;
    selected = -1;
    render();
    schedule();
  }

  function play(move) {
    history.push(apply(current(), move, herd));
    selected = -1;
    render();
    schedule();
  }

  function tap(point) {
    if (lesson >= 0) {
      if (complete) return;
      const [from, to] = course[lesson].m;
      wrongPoint = point !== from && (point !== to || selected !== from);
      if (point === from) {
        selected = from;
        render();
      } else if (point === to && selected === from) {
        history.push(apply(current(), [from, to], herd));
        selected = -1;
        complete = true;
        render();
      } else {
        render();
      }
      return;
    }

    if (result() !== null || ai()) return;
    const state = current();
    if (state.b[point] === actor(state, herd)) {
      selected = selected === point ? -1 : point;
      render();
      return;
    }
    const move = moves(state, herd).find(([from, to]) => from === selected && to === point);
    if (move) play(move);
  }

  function schedule() {
    clearTimeout(timer);
    if (!ai() || result() !== null) return;
    timer = setTimeout(() => {
      if (!ai() || result() !== null) return;
      const move = choose(current(), { herd, level: el('level').value });
      if (move) play(move);
    }, 80);
  }

  function reset() {
    if (lesson >= 0) {
      loadLesson(lesson);
      return;
    }
    clearTimeout(timer);
    history = [start()];
    selected = -1;
    render();
    schedule();
  }

  function render() {
    const state = current();
    const winner = result();
    const targets = winner === null && !ai()
      ? moves(state, herd).filter(([from]) => from === selected).map(([, to]) => to)
      : [];
    const guide = lesson >= 0 && !complete ? course[lesson].m[selected < 0 ? 0 : 1] : -1;
    const focused = board.contains(document.activeElement) && document.activeElement.getAttribute('data-i');
    const markup = boardMarkup(state, herd, {
      selected, targets, guide,
      pointLabel: (index, piece) => text('point') + ' ' + (index + 1) + ' · ' + text(['empty', 'blue', 'red'][piece]),
    });
    const svg = new DOMParser().parseFromString(
      '<svg xmlns="http://www.w3.org/2000/svg">' + markup + '</svg>', 'image/svg+xml'
    ).documentElement;
    if (svg.namespaceURI !== board.namespaceURI || svg.localName !== 'svg') {
      throw new Error('Could not render SVG board');
    }
    const points = document.createDocumentFragment();
    for (let i = 0; i < svg.childNodes.length; i++) {
      points.appendChild(document.importNode(svg.childNodes[i], true));
    }
    board.textContent = '';
    board.appendChild(points);
    if (focused) board.querySelector('[data-i="' + focused + '"]').focus();

    el('mode').disabled = lesson >= 0;
    el('level').disabled = lesson >= 0 || el('mode').value === 'local';
    el('teach').textContent = text(lesson < 0 ? 'tutorial' : 'exitTutorial');
    el('nextLesson').hidden = lesson < 0 || !complete;
    el('nextLesson').textContent = text(lesson === course.length - 1 ? 'finish' : 'next');
    el('lesson').hidden = lesson < 0;
    if (lesson >= 0) {
      const step = course[lesson];
      const title = step.title ? translate(language, step.title) + ' · ' : '';
      const instruction = translate(language, step.text);
      const feedback = step.feedback;
      const message = complete ? (feedback ? translate(language, feedback) : text('correct'))
        : wrongPoint ? text('guide') : instruction;
      el('lesson').textContent = (lesson + 1) + ' / ' + course.length + ' · ' + title + message;
    }
    const turn = herd ? herdTurn(state) : null;
    let status = state.t === 1 ? 'blueTurn' : 'redTurn';
    if (winner !== null) status = ['draw', 'blueWins', 'redWins'][winner];
    else if (turn?.kind === 'relief') status = turn.actor === 1 ? 'blueRelief' : 'redRelief';
    else if (turn?.kind === 'unresolved') status = 'reliefUnresolved';
    el('status').textContent = text(status) + ' · ' + state.b.filter(x => x === 1).length + ' : ' +
      state.b.filter(x => x === 2).length + ' · ' + text('moves') + ' ' + (history.length - 1);
    if (herd) {
      const chaser = herdChaser(state);
      el('chase').hidden = !chaser || winner !== null;
      if (chaser) el('chase').textContent = text(chaser === 1 ? 'blueChase' : 'redChase');
    }
    el('undo').disabled = lesson >= 0 || history.length === 1;
    el('guidance').hidden = targets.length === 0;
    board.setAttribute('aria-label', text('board'));
  }

  function selectPoint(event) {
    const point = event.target.closest('[data-i]');
    if (point && board.contains(point)) tap(Number(point.getAttribute('data-i')));
  }

  render();
  board.addEventListener('click', selectPoint);
  board.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectPoint(event);
    }
  });
  el('teach').onclick = toggleLesson;
  el('nextLesson').onclick = () => {
    if (lesson === course.length - 1) toggleLesson();
    else loadLesson(lesson + 1);
  };
  el('mode').onchange = reset;
  el('level').onchange = schedule;
  el('reset').onclick = reset;
  if (siteLanguage) {
    window.addEventListener('runlu:languagechange', event => {
      language = event.detail.language;
      render();
    });
    window.addEventListener('storage', event => {
      if (event.key === preferenceKey && locales.includes(event.newValue)) {
        siteLanguage.apply(event.newValue, { announce: true });
      }
    });
  } else {
    useFallbackLocale();
    selectLanguage.addEventListener('change', () => {
      language = selectLanguage.value;
      try { localStorage.setItem(preferenceKey, language); } catch { /* File viewers may block storage. */ }
      useFallbackLocale();
      render();
    });
  }
  el('undo').onclick = () => {
    clearTimeout(timer);
    if (history.length > 1) history.pop();
    while (el('mode').value === 'ai' && actor(current(), herd) === 2 && history.length > 1) history.pop();
    selected = -1;
    render();
    schedule();
  };
  el('lang').disabled = false;
  el('teach').disabled = false;
  el('reset').disabled = false;
  el('boot').hidden = true;
  if (herd && window.location.hash === '#push-a2') {
    saved = history;
    loadLesson(lessons.herd.length);
    board.scrollIntoView({ block: 'nearest' });
  }
}

try {
  init();
} catch (error) {
  const boot = document.getElementById('boot');
  // The shared language manager may apply static translations after this catch.
  locales.forEach((locale, i) => { boot.dataset[locale] = copy.failed[i]; });
  boot.textContent = text('failed');
  if (!siteLanguage) useFallbackLocale();
  console.error(error);
}
