import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as folk from '../../../heritage-games/rhg006.mjs';
import * as gomoku from '../../../heritage-games/gomoku/engine.mjs';
import { lessons as folkLessons } from '../../../heritage-games/tutorial.mjs';
import { lessons as gomokuLessons, answers } from '../../../heritage-games/gomoku/lessons.mjs';
import { boardMarkup } from '../../../heritage-games/board.mjs';
import { point } from '../../../heritage-games/gomoku/board.mjs';
import { comeback } from '../../../heritage-games/comeback-record.mjs';

const namespace = {};
runInNewContext(readFileSync(new URL('../Resources/engine.js', import.meta.url), 'utf8'), namespace);
const call = (op, game, options = {}) => JSON.parse(namespace.runluHeritage(JSON.stringify({ op, game, ...options })));
const catalog = call('catalog');
assert.deepEqual(catalog.comeback, comeback);
assert.deepEqual(Object.values(catalog.games).map(game => game.lessons.length), [2,11,6]);
for (const [id, initial] of [['block', folk.blockStart()], ['herd', folk.herdStart()]]) {
  const actual = [...boardMarkup(initial, id === 'herd').matchAll(/class="hit" cx="(\d+)" cy="(\d+)"/g)]
    .map(match => match.slice(1).map(Number));
  assert.deepEqual(catalog.games[id].points, actual);
}
assert.deepEqual(catalog.games.herd.edges, folk.edges);
assert.deepEqual(catalog.games.gomoku.points, gomoku.newBoard().map((_, i) => point(i)));
for (const game of Object.values(catalog.games)) {
  assert.equal(game.title.length, 4);
  assert.equal(game.rules.length, 4);
  for (const lesson of game.lessons) {
    assert(lesson.title.length === 4 && lesson.prompt.length === 4 && lesson.feedback.length === 4);
  }
}

for (const game of ['block','herd','gomoku']) {
  const course = game === 'gomoku' ? gomokuLessons : folkLessons[game];
  for (const [index, exercise] of course.entries()) {
    const expected = game === 'gomoku' ? answers(exercise).map(i => [i]) : [exercise.m];
    const state = call('lesson', game, { index });
    assert.deepEqual(state.hints, expected);
    for (const move of expected) {
      const attempted = call('lesson', game, { index, move });
      assert.equal(attempted.correct, true);
      assert.equal(attempted.snapshot.last, move[move.length - 1]);
    }
    assert.equal(call('lesson', game, { index, move: [-1, -1] }).correct, false);
  }
}

const blockQueue = [[folk.blockStart(), []]];
const seen = new Set();
for (const [state, moves] of blockQueue) {
  const k = folk.key(state);
  if (seen.has(k)) continue;
  seen.add(k);
  const board = call('position', 'block', { moves });
  assert.deepEqual(board.board, state.b);
  assert.deepEqual(board.legal, folk.moves(state));
  assert.equal(board.result, folk.terminal(state));
  if (board.legal.length) {
    assert.deepEqual(call('ai','block',{moves,level:3}), folk.choose(state,{level:'master'}));
  }
  for (const move of board.legal) {
    const next = folk.apply(state, move);
    assert.deepEqual(call('apply','block',{moves,move}).board, next.b);
    if (!seen.has(folk.key(next))) blockQueue.push([next, [...moves, move]]);
  }
}
assert.equal(seen.size, 57);

const herdMoves = [];
const herdHistory = [folk.herdStart()];
for (const move of comeback) {
  const current = herdHistory.at(-1);
  const before = call('position', 'herd', { moves: herdMoves });
  assert.deepEqual(before.board, current.b);
  assert.deepEqual(before.legal, folk.moves(current, true));
  assert.equal(before.actor, folk.herdTurn(current).actor);
  assert.equal(before.chaser, folk.herdChaser(current));
  const next = folk.apply(current, move, true);
  herdHistory.push(next);
  const after = call('apply','herd',{moves:herdMoves,move});
  assert.deepEqual(after.board, next.b);
  assert.equal(after.result, folk.outcome(herdHistory, true));
  herdMoves.push(move);
}
assert.equal(call('position','herd',{moves:herdMoves}).result, 1);
const teaching = call('lesson','herd',{index:4}).snapshot;
assert.equal(teaching.phase, 'relief');
assert.equal(teaching.actor, 2);

const line = [0, 15, 1, 17, 2, 19, 3, 21, 4];
let gBoard = gomoku.newBoard();
const gomokuMoves = [];
for (const [ply, i] of line.entries()) {
  const next = gomoku.play(gBoard, i, ply % 2 + 1);
  const snapshot = call('apply','gomoku',{moves:gomokuMoves,move:[i]});
  assert.deepEqual(snapshot.board, next.board);
  assert.deepEqual(snapshot.win, next.win);
  if (ply === 7) {
    const choice = call('ai','gomoku',{moves:[...gomokuMoves,[i]],level:3});
    assert.deepEqual(choice,[4]);
  }
  gBoard = next.board;
  gomokuMoves.push([i]);
}
assert.equal(call('position','gomoku',{moves:gomokuMoves}).result, 1);
assert.throws(() => call('apply','gomoku',{moves:gomokuMoves,move:[7]}), /over/);
assert.throws(() => call('apply','gomoku',{moves:[],move:[225]}), /Illegal/);
console.log('PASS: original engines through the generated bridge: 57 Block states, 99 Herd moves, Gomoku win/AI and all 16 lessons');
