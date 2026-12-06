import assert from 'node:assert/strict';
import { apply, choose, ha, herdChaser, herdStart, herdTurn, key, moves, outcome, terminal } from './rhg006.mjs';
import { lessons } from './tutorial.mjs';
import { comeback } from './comeback-record.mjs';

const board = (blue, red, t = 1) => ({
  b: Array.from({ length: 29 }, (_, i) => blue.includes(i) ? 1 : red.includes(i) ? 2 : 0),
  t,
});
const count = (s, side) => s.b.filter(piece => piece === side).length;
const [relief, trap, counterattack, reversal] = lessons.herd.slice(4);
const direct = herdTurn(relief.s);
assert.equal(direct.kind, 'relief');
assert.equal(direct.actor, 2);
assert.equal(direct.remaining, 1);
assert.equal(terminal(relief.s, true), null);
assert.throws(() => apply(relief.s, [7, 13], true), /illegal move/);
assert.deepEqual(apply(relief.s, relief.m, true).b, counterattack.s.b);
assert.equal(herdTurn(counterattack.s).actor, 1);
assert.equal(herdTurn(counterattack.s).kind, 'normal');
assert.equal(herdChaser(counterattack.s), 2);
const comebackPosition = apply(counterattack.s, counterattack.m, true);
assert.deepEqual([count(comebackPosition, 1), count(comebackPosition, 2)], [3, 7]);
assert.equal(herdChaser(comebackPosition), 0);
assert.equal(count(apply(apply(trap.s, trap.m, true), [17, 12], true), 2), 3);
assert.equal(herdChaser(apply(reversal.s, reversal.m, true)), 2);

for (const state of [relief.s, counterattack.s, reversal.s]) {
  for (const level of ['easy', 'normal', 'master']) {
    const move = choose(state, { herd: true, level, random: () => 0 });
    assert(moves(state, true).some(([from, to]) => from === move[0] && to === move[1]));
    assert.equal(state.b[move[0]], herdTurn(state).actor);
    apply(state, move, true);
  }
}
assert.deepEqual(choose(counterattack.s, { herd: true, level: 'master' }), counterattack.m);

// For each off-tip location, there are more than nine other points at distances
// 1 through 3. Nine opposing pieces cannot occupy them all.
for (let lone = 0; lone < 28; lone++) {
  const nearby = new Set([lone]);
  for (let radius = 0; radius < 3; radius++) {
    for (const point of [...nearby]) for (const next of ha[point]) nearby.add(next);
  }
  assert(nearby.size >= 11, 'within three edges of point ' + lone);
}

const indirect = board([0], [1, 2, 3, 5, 6, 7, 10, 11, 12]);
const indirectTurn = herdTurn(indirect);
assert.equal(indirectTurn.remaining, 2);
for (const first of indirectTurn.options) {
  const intermediate = apply(indirect, first, true);
  const second = herdTurn(intermediate);
  assert.equal(second.remaining, 1);
  assert.equal(second.actor, 2);
  for (const move of second.options) {
    const freed = apply(intermediate, move, true);
    assert.equal(herdTurn(freed).kind, 'normal');
    assert.equal(herdTurn(freed).actor, 1);
    assert(moves(freed, true).length);
  }
}

const cycle = [[1,2],[0,1],[5,0],[0,5],[1,0],[2,1]];
const repeated = [relief.s];
for (const move of [...cycle, ...cycle]) {
  assert.equal(outcome(repeated, true), null);
  repeated.push(apply(repeated[repeated.length - 1], move, true));
}
assert.equal(key(repeated[repeated.length - 1]), key(relief.s));
assert.equal(outcome(repeated, true), 0);
assert.equal(terminal(board([28], [1, 2, 3, 4, 5, 6, 25, 26, 27]), true), 2);
assert.equal(terminal(board([28], [1, 2, 3, 4, 5, 6, 24, 25, 26]), true), null);

const history = [herdStart()];
for (const move of comeback) {
  assert.equal(outcome(history, true), null);
  history.push(apply(history[history.length - 1], move, true));
}
assert.equal(count(history[50], 1), 1);
assert.equal(count(history[51], 1), 3);
assert.equal(herdChaser(history[51]), 0);
assert.equal(herdChaser(history[67]), 1);
assert.equal(outcome(history, true), 1);
console.log('PASS: direct and shortest-path relief, 28-point bound, conversion, role reversal, AI parity, draw and 99-ply comeback');
