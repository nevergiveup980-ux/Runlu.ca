import { choose, newBoard, N, play } from './engine.mjs';
import { answers, assess, lessons, setup } from './lessons.mjs';
import { coordinate, intersection, point, size } from './board.mjs';
import { copy, lessonPrompts, locales } from './language.mjs';

const el = id => document.getElementById(id);
const board = el('board');
const manager = window.RUNLULanguage;
const preferenceKey = 'runlu_site_language';
const initial = () => ({ board: newBoard(), turn: 1, win: [], draw: false });
let language = manager ? manager.get() : 'en';
let history = [initial()];
let activeLesson = false;
let lessonIndex = 0;
let lessonState;
let feedback;
let selected = -1;
let cursor = 112;
let keyboard = false;
let task;
let failed = false;

const current = () => history[history.length - 1];
const translate = key => copy[key][locales.indexOf(language)];
const computer = () => el('mode').value === 'ai' && current().turn !== Number(el('side').value);
const ended = () => current().win.length || current().draw;

function render() {
  const state = activeLesson ? lessonState : current();
  const marks = document.createDocumentFragment();
  function circle(i, radius, className) {
    const [x, y] = point(i);
    const node = document.createElementNS(board.namespaceURI, 'circle');
    node.setAttribute('cx', x);
    node.setAttribute('cy', y);
    node.setAttribute('r', radius);
    node.setAttribute('class', className);
    node.setAttribute('data-point', i);
    marks.appendChild(node);
  }

  state.board.forEach((side, i) => {
    if (!side) return;
    const color = side === 1 ? 'black' : 'white';
    circle(i, 8.7, 'stone ' + color + (state.win.includes(i) ? ' won' : ''));
  });
  if (activeLesson && feedback === 'hinted') {
    for (const i of answers(lessons[lessonIndex])) circle(i, 6, 'hint');
  }
  if (state.last !== undefined) circle(state.last, 2.3, 'last');
  if (selected >= 0) circle(selected, 8.4, 'selection');
  if (keyboard) circle(cursor, 5.5, 'cursor');
  el('marks').textContent = '';
  el('marks').appendChild(marks);
  el('coordinates').toggleAttribute('hidden', !el('showCoordinates').checked);
  for (const id of ['mode', 'reset']) el(id).disabled = activeLesson;
  el('side').disabled = activeLesson || el('mode').value !== 'ai';
  el('level').disabled = el('side').disabled;
  el('undo').disabled = activeLesson || history.length <= (el('mode').value === 'ai' && el('side').value === '2' ? 2 : 1);
  el('pending').hidden = selected < 0;
  el('picked').textContent = selected < 0 ? '' : coordinate(selected);
  el('lessonPanel').hidden = !activeLesson;
  el('lessonToggle').textContent = translate(activeLesson ? 'resume' : 'start');
  el('lessonFeedback').textContent = feedback ? translate(feedback) : '';
  el('lessonPrompt').textContent = lessonPrompts[lessonIndex][locales.indexOf(language)];
  el('nextLesson').disabled = feedback !== 'correct' || lessonIndex === lessons.length - 1;
  el('hint').disabled = feedback === 'correct';
  const status = activeLesson ? '' : failed ? 'computerError' : task ? 'thinking'
    : state.win.length ? (state.turn === 2 ? 'blackWin' : 'whiteWin')
    : state.draw ? 'draw' : state.turn === 1 ? 'blackTurn' : 'whiteTurn';
  el('status').textContent = status ? translate(status) : '';
  board.setAttribute('aria-label', translate('board') + (keyboard ? ' · ' + coordinate(cursor) + ' · ' +
    translate(['empty', 'black', 'white'][state.board[cursor]]) : ''));
  if (state.last !== undefined) {
    el('lastCoordinate').textContent = coordinate(state.last);
  } else {
    el('lastCoordinate').textContent = '';
  }
}

function cancelTask() {
  if (!task) return;
  if (task.worker) task.worker.terminate();
  clearTimeout(task.timer);
  task = undefined;
}

function schedule() {
  cancelTask();
  failed = false;
  if (activeLesson || !computer() || ended()) {
    render();
    return;
  }
  const state = current();
  const level = Number(el('level').value);
  const request = {};
  task = request;
  const result = move => {
    if (task !== request) return;
    cancelTask();
    if (!commit(move)) {
      failed = true;
      render();
    }
  };
  const fallback = () => {
    if (task !== request) return;
    if (request.worker) request.worker.terminate();
    request.worker = undefined;
    request.timer = setTimeout(() => {
      try { result(choose(state.board, state.turn, level)); } catch { result(-1); }
    }, 60);
  };
  // Send after the thinking state has had time to paint. Cancellation clears
  // this timer before dispatch or terminates a worker already searching.
  request.timer = setTimeout(() => {
    if (task !== request) return;
    try {
      request.worker = new Worker('ai.js');
      request.worker.onmessage = event => result(event.data);
      request.worker.onerror = fallback;
      request.worker.postMessage({ board: state.board, side: state.turn, level });
    } catch {
      fallback();
    }
  }, 60);
  render();
}

function commit(i) {
  const state = current();
  const next = !ended() && play(state.board, i, state.turn);
  if (!next) return false;
  history.push({ ...next, last: i });
  selected = -1;
  schedule();
  return true;
}

function confirmMove(i) {
  selected = -1;
  if (activeLesson) {
    if (feedback !== 'correct') {
      const lesson = lessons[lessonIndex];
      feedback = assess(lesson, i) ? 'correct' : 'wrong';
      if (feedback === 'correct') lessonState = { ...play(lessonState.board, i, 1), last: i };
    }
    render();
  } else if (!computer()) {
    commit(i);
  }
}

function select(i) {
  if (i < 0 || (!activeLesson && (computer() || ended())) || (activeLesson && feedback === 'correct')) return;
  if ((activeLesson ? lessonState : current()).board[i]) return;
  if (el('confirm').checked) {
    selected = i;
    render();
  } else {
    confirmMove(i);
  }
}

function resetLesson() {
  lessonState = { ...initial(), board: setup(lessons[lessonIndex]) };
  selected = -1;
  feedback = undefined;
  render();
}

function resetGame() {
  cancelTask();
  selected = -1;
  history = [initial()];
  schedule();
}

function init() {
  board.addEventListener('click', event => {
    // The SVG is square. Its client rect includes layout, scrolling and CSS
    // scale in both engines, including WebKit's older screen matrix behavior.
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) * size / rect.width;
    const y = (event.clientY - rect.top) * size / rect.height;
    keyboard = false;
    select(intersection(x, y));
  });
  board.addEventListener('keydown', event => {
    const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (keys[event.key]) {
      event.preventDefault();
      const [dx, dy] = keys[event.key];
      const clamp = n => Math.max(0, Math.min(N - 1, n));
      cursor = clamp(cursor % N + dx) + N * clamp(Math.floor(cursor / N) + dy);
      keyboard = true;
      render();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(cursor);
    }
  });
  el('mode').onchange = resetGame;
  el('side').onchange = resetGame;
  el('level').onchange = schedule;
  el('reset').onclick = resetGame;
  el('undo').onclick = () => {
    cancelTask();
    history.pop();
    while (history.length > 1 && computer()) history.pop();
    selected = -1;
    schedule();
  };
  el('showCoordinates').onchange = render;
  el('confirm').onchange = el('cancel').onclick = () => { selected = -1; render(); };
  el('place').onclick = () => { if (selected >= 0) confirmMove(selected); };
  el('lessonToggle').onclick = () => {
    cancelTask();
    selected = -1;
    activeLesson = !activeLesson;
    if (activeLesson) resetLesson();
    else { feedback = undefined; schedule(); }
  };
  el('lessonSelect').onchange = () => { lessonIndex = Number(el('lessonSelect').value); resetLesson(); };
  el('retry').onclick = resetLesson;
  el('hint').onclick = () => { feedback = 'hinted'; render(); };
  el('nextLesson').onclick = () => {
    lessonIndex++;
    el('lessonSelect').value = String(lessonIndex);
    resetLesson();
  };
  if (manager) {
    window.addEventListener('runlu:languagechange', ({ detail }) => {
      language = detail.language;
      render();
    });
    window.addEventListener('storage', event => {
      if (event.key === preferenceKey && locales.includes(event.newValue)) {
        manager.apply(event.newValue, { announce: true });
      }
    });
  }
  resetLesson();
  el('boot').hidden = true;
}

try {
  init();
} catch (error) {
  const message = el('boot');
  locales.forEach((locale, i) => { message.dataset[locale] = copy.failure[i]; });
  message.textContent = translate('failure');
  console.error(error);
}
