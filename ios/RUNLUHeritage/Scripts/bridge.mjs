import * as folk from './web/rhg006.mjs';
import { lessons as folkLessons, threeMoveLessons } from './web/tutorial.mjs';
import { copy as folkCopy } from './web/language.mjs';
import { threeMoveComeback } from './web/three-move-record.mjs';
import { comeback } from './web/comeback-record.mjs';
import * as gomoku from './web/gomoku/engine.mjs';
import { answers, assess, lessons as gomokuLessons, setup } from './web/gomoku/lessons.mjs';
import { copy as gomokuCopy, lessonTitles, lessonPrompts } from './web/gomoku/language.mjs';

const pointGrid = Array.from({ length: 225 }, (_, i) => [20 + 20 * (i % 15), 20 + 20 * Math.floor(i / 15)]);
const gridEdges = Array.from({ length: 15 }, (_, i) => [[15*i,15*i+14],[i,210+i]]).flat();
const tiles = {
  block: { points: [[100,70],[280,70],[190,160],[100,250],[280,250]], edges: [[0,1],[0,2],[0,3],[1,2],[2,3],[2,4],[3,4]], width: 380, height: 320, title: folkCopy.block, rules: folkCopy.blockRules },
  herd: { points: Array.from({length:25}, (_,i) => [34 + (i%5)*50,60 + Math.floor(i/5)*50]).concat([[284,110],[284,160],[284,210],[334,160]]), edges: folk.edges, width: 380, height: 320, title: folkCopy.herd, rules: folkCopy.herdRules },
  gomoku: { points: pointGrid, edges: gridEdges, width: 320, height: 320, title: gomokuCopy.catalogTitle, rules: gomokuCopy.rules },
};

function start(kind, rules) {
  return kind === 'gomoku' ? { board: gomoku.newBoard(), turn: 1, win: [], draw: false }
    : kind === 'block' ? folk.blockStart() : folk.herdStart(rules);
}

function status(kind, history) {
  const state = history[history.length - 1];
  if (kind === 'gomoku') return state.win.length ? 3 - state.turn : state.draw ? 0 : null;
  return folk.outcome(history, kind === 'herd');
}

function apply(kind, state, move) {
  if (kind === 'gomoku') return gomoku.play(state.board, move[0], state.turn);
  if (!folk.moves(state, kind === 'herd').some(m => m.length === move.length && m.every((v,i) => move[i] === v))) return null;
  return folk.apply(state, move, kind === 'herd');
}

function replay(kind, moves, rules) {
  const history = [start(kind, rules)];
  for (const move of moves) {
    if (status(kind, history) !== null) throw Error('Move after terminal state');
    const next = apply(kind, history[history.length - 1], move);
    if (!next) throw Error('Illegal move in replay');
    history.push(next);
  }
  return history;
}

function snapshot(kind, history, last, allowed) {
  const state = history[history.length - 1];
  const result = status(kind, history);
  const turn = kind === 'herd' ? folk.herdTurn(state) : null;
  const board = state.board ?? state.b;
  const legal = result !== null ? [] : kind === 'gomoku'
    ? board.flatMap((value, i) => value ? [] : [[i]])
    : folk.moves(state, kind === 'herd');
  return {
    board, actor: turn?.actor ?? state.turn ?? state.t, phase: turn?.kind ?? 'normal',
    chaser: kind === 'herd' ? folk.herdChaser(state) : 0, result, legal: allowed ?? legal,
    last: last?.[last.length - 1] ?? null, win: state.win ?? [],
  };
}

function lesson(kind, index, move) {
  if (kind === 'gomoku') {
    const exercise = gomokuLessons[index];
    const state = { ...start(kind), board: setup(exercise) };
    const allowed = answers(exercise).map(i => [i]);
    const correct = move != null && assess(exercise, move[0]);
    return { correct, hints: allowed, snapshot: snapshot(kind,
      [correct ? apply(kind, state, move) : state], correct ? move : null, correct ? [] : null) };
  }
  const exercise = folkLessons[kind][index] ?? (kind === 'herd' ? threeMoveLessons[index - folkLessons.herd.length] : undefined);
  const correct = move != null && exercise.m.every((v, i) => v === move[i]);
  return { correct, hints: [exercise.m], snapshot: snapshot(kind,
    correct ? [exercise.s, apply(kind, exercise.s, move)] : [exercise.s], correct ? move : null, correct ? [] : null) };
}

const fallbackTitles = [
  ['Move to the centre','走到中央','Aller au centre','Ir al centro'],
  ['Move along the edge','沿边走棋','Suivre le bord','Seguir el borde'],
];
const herdTitles = [
  ['Opening move','第一步','Premier coup','Primer movimiento'],
  ['Pinch','夹子','Encadrer un pion','Aprisionar una ficha'],
  ['Split','挑子','Séparer deux pions','Separar dos fichas'],
  ['Trap at the tip','尖角围堵','Bloquer à la pointe','Bloquear en la punta'],
];

function catalog() {
  for (const [kind, tile] of Object.entries(tiles)) {
    tile.lessons = kind === 'gomoku'
      ? lessonTitles.map((title, i) => ({ title, prompt: lessonPrompts[i], feedback: gomokuCopy.correct }))
      : (kind === 'herd' ? [...folkLessons.herd, ...threeMoveLessons] : folkLessons[kind]).map((entry, i) => ({
        title: entry.title ?? (kind === 'block' ? fallbackTitles : herdTitles)[i],
        prompt: entry.text, feedback: entry.feedback ?? folkCopy.correct,
      }));
  }
  return {
    games: tiles, comeback, threeMoveComeback,
    heritage: [folkCopy.philosophy, folkCopy.philosophyLasting, folkCopy.philosophyPractice, folkCopy.philosophyWelcome],
    herdPhilosophy: [folkCopy.comebackLead, folkCopy.comebackOdds, folkCopy.comebackTurn, folkCopy.comebackClose],
    gomokuPhilosophy: [gomokuCopy.motto, gomokuCopy.philosophy1, gomokuCopy.philosophy2, gomokuCopy.philosophy3],
    experimental: folkCopy.experimental,
    herdCandidate: [folkCopy.threeVersion, folkCopy.threeRules, folkCopy.threeSource],
    reliefSource: folkCopy.reliefSource,
  };
}

globalThis.runluHeritage = input => {
  const { op, game, moves = [], move, level, index, rules } = JSON.parse(input);
  if (op === 'catalog') return JSON.stringify(catalog());
  if (!Object.prototype.hasOwnProperty.call(tiles, game)) throw Error('Unknown game');
  if (op === 'lesson') return JSON.stringify(lesson(game, index, move));
  const history = replay(game, moves, rules);
  const state = history[history.length - 1];
  if (op === 'position') return JSON.stringify(snapshot(game, history, moves[moves.length - 1]));
  if (status(game, history) !== null) throw Error('Game is over');
  if (op === 'apply') return JSON.stringify(snapshot(game, replay(game, moves.concat([move]), rules), move));
  if (op === 'ai') {
    const pick = game === 'gomoku' ? [gomoku.choose(state.board, state.turn, level)]
      : folk.choose(state, { herd: game === 'herd', level: ['easy','normal','master'][level - 1] });
    if (!pick || pick[0] < 0) return 'null';
    return JSON.stringify(pick);
  }
  throw Error('Unsupported operation');
};
