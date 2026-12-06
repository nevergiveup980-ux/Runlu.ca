import { lessons } from './tutorial.mjs';
import { blockStart, herdStart, moves, apply, choose, terminal, key } from './rhg006.mjs';
import { boardMarkup } from './board.mjs';

function init() {
  const herd = document.body.dataset.game === 'herd';
  const start = herd ? herdStart : blockStart;
  const course = lessons[herd ? 'herd' : 'block'];
  const el = id => document.getElementById(id);
  const board = el('board');
  let history = [start()];
  let selected = -1;
  let en = false;
  let timer;
  let lesson = -1;
  let complete = false;
  let saved;

  const tr = (zh, english) => en ? english : zh;
  const name = side => side === 1 ? tr('蓝方', 'Blue') : tr('红方', 'Red');
  const current = () => history[history.length - 1];
  const ai = () => lesson < 0 && el('mode').value === 'ai' && current().t === 2;

  function result() {
    const state = current();
    const winner = terminal(state, herd);
    if (winner !== null) return winner;
    const stateKey = key(state);
    return history.filter(past => key(past) === stateKey).length >= 3 ? 0 : null;
  }

  function loadLesson(index) {
    clearTimeout(timer);
    lesson = index;
    complete = false;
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
      if (point === from) {
        selected = from;
        render();
      } else if (point === to && selected === from) {
        history.push(apply(current(), [from, to], herd));
        selected = -1;
        complete = true;
        render();
      } else {
        el('lesson').textContent = tr('请按提示选择金色标记的棋点。', 'Follow the highlighted points.');
      }
      return;
    }

    if (result() !== null || ai()) return;
    const state = current();
    if (state.b[point] === state.t) {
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
    const markup = boardMarkup(state, herd, { selected, targets, guide, en, interactive: true });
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

    document.documentElement.lang = en ? 'en' : 'zh';
    document.title = herd ? tr('赶牛蛋', 'HERD THE BULL') : tr('憋死牛', 'BLOCK THE BULL');
    el('title').textContent = document.title;
    el('lang').textContent = en ? '中文' : 'English';
    el('modeLabel').textContent = tr('模式', 'Mode');
    el('mode').options[0].text = tr('双人', 'Two players');
    el('mode').options[1].text = tr('人机', 'Vs computer');
    el('levelLabel').textContent = tr('难度', 'Level');
    ['初级', '中级', '高级'].forEach((label, i) => {
      el('level').options[i].text = tr(label, ['Easy', 'Normal', 'Master'][i]);
    });
    el('mode').disabled = lesson >= 0;
    el('level').disabled = lesson >= 0 || el('mode').value === 'local';
    el('teach').textContent = lesson < 0 ? tr('互动教学', 'Tutorial') : tr('退出教学', 'Exit tutorial');
    el('nextLesson').hidden = lesson < 0 || !complete;
    el('nextLesson').textContent = lesson === course.length - 1 ? tr('完成教学', 'Finish') : tr('下一课', 'Next lesson');
    el('lesson').hidden = lesson < 0;
    if (lesson >= 0) {
      const step = course[lesson];
      el('lesson').textContent = (lesson + 1) + ' / ' + course.length + ' · ' +
        (complete ? tr('正确！', 'Correct!') : tr(step.zh, step.en));
    }
    const status = winner === null ? name(state.t) + tr('走棋', ' to move')
      : winner === 0 ? tr('和棋', 'Draw') : name(winner) + tr('获胜', ' wins');
    el('status').textContent = status + ' · ' + state.b.filter(x => x === 1).length + ' : ' +
      state.b.filter(x => x === 2).length + ' · ' + tr('步数 ', 'Moves ') + (history.length - 1);
    el('undo').textContent = tr('悔棋', 'Undo');
    el('undo').disabled = lesson >= 0 || history.length === 1;
    el('reset').textContent = tr('重新开局', 'Restart');
    el('ruleTitle').textContent = tr('游戏规则', 'Rules');
    el('rulesZh').hidden = en;
    el('rulesEn').hidden = !en;
    el('note').textContent = tr('实验复原版本 · 规则尚待考证。', 'Experimental reconstruction · Historical rules remain under review.');
    board.setAttribute('aria-label', tr('游戏棋盘', 'Game board'));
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
  el('lang').onclick = () => { en = !en; render(); };
  el('undo').onclick = () => {
    clearTimeout(timer);
    if (history.length > 1) history.pop();
    if (el('mode').value === 'ai' && current().t === 2 && history.length > 1) history.pop();
    selected = -1;
    render();
    schedule();
  };
  el('lang').disabled = false;
  el('teach').disabled = false;
  el('reset').disabled = false;
  el('boot').hidden = true;
}

try {
  init();
} catch (error) {
  document.getElementById('boot').textContent =
    '初始化失败。请重新载入，或在 Safari 打开 HTTPS 工程预览。 Initialization failed. Reload or open the HTTPS preview in Safari.';
  console.error(error);
}
