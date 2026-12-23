import assert from 'node:assert/strict';
import { apply, choose, herdStart, herdTurn, HERD_THREE, outcome } from './rhg006.mjs';
import { lessons, threeMoveLessons } from './tutorial.mjs';
import { comeback } from './comeback-record.mjs';
import { threeMoveComeback } from './three-move-record.mjs';

const position = (own, enemy) => ({
  rules: HERD_THREE, t: 1,
  b: Array.from({ length: 29 }, (_, i) => own.includes(i) ? 1 : enemy.includes(i) ? 2 : 0),
});
const [push, counter, all] = threeMoveLessons;
assert.equal(apply(push.s, push.m, true).b[5], 1);
assert.equal(apply(counter.s, counter.m, true).b[15], 2);
assert.equal(apply({ ...push.s, rules: undefined }, push.m, true).b[5], 2);
const combined = apply(all.s, all.m, true);
for (const target of [6, 10, 13, 18]) assert.equal(combined.b[target], 1);
assert.equal(combined.b[24], 2);
assert.equal(apply(position([6, 10, 13], [12, 24]), [6, 11], true).b.filter(x => x === 1).length, 4);
assert.equal(apply(position([7, 18], [24, 4]), [7, 12], true).b[24], 1);
assert.equal(apply(position([6, 16], [20, 4]), [6, 11], true).b[20], 2);
assert.equal(apply(position([16, 10], [5]), push.m, true).b[5], 2);
assert.equal(apply(position([7, 11, 14], [10, 13, 9, 24]), [7, 12], true).b[9], 2);
assert.throws(() => apply(push.s, [16, 5], true), /illegal/);
for (const level of ['easy', 'normal', 'master']) {
  for (const exercise of threeMoveLessons) {
    const move = choose(exercise.s, { herd: true, level, random: () => 0 });
    const side = exercise.s.t;
    assert(apply(exercise.s, move, true).b.filter(x => x === side).length >
      exercise.s.b.filter(x => x === side).length, level);
  }
}

const threatened = position([5, 24, 19, 21, 3], [16, 10, 4, 8, 23]);
const risk = move => {
  const next = apply(threatened, move, true);
  const red = next.b.filter(x => x === 2).length;
  return Math.max(0, ...herdTurn(next).options.map(reply =>
    apply(next, reply, true).b.filter(x => x === 2).length - red));
};
assert.equal(risk([3, 2]), 2);
for (const level of ['easy', 'normal', 'master']) {
  assert.equal(risk(choose(threatened, { herd: true, level, random: () => 0 })), 1);
}
const direct = { ...lessons.herd[4].s, rules: HERD_THREE };
assert.equal(herdTurn(direct).remaining, 1);
assert.equal(herdTurn(apply(direct, lessons.herd[4].m, true)).actor, 1);
const indirect = position([0], [1, 2, 3, 5, 6, 7, 10, 11, 12]);
assert.equal(herdTurn(indirect).remaining, 2);
for (const move of herdTurn(indirect).options) {
  const after = apply(indirect, move, true);
  assert.equal(herdTurn(after).remaining, 1);
  for (const next of herdTurn(after).options) {
    assert.equal(herdTurn(apply(after, next, true)).actor, 1);
  }
}
assert.equal(outcome([direct, direct, direct], true), 0);
assert.equal(outcome([position([28], [1, 2, 3, 4, 5, 6, 25, 26, 27])], true), 2);

const old = [herdStart(HERD_THREE)];
for (const m of comeback.slice(0, 15)) old.push(apply(old.at(-1), m, true));
assert.throws(() => apply(old.at(-1), comeback[15], true), /illegal/);
const history = [herdStart(HERD_THREE)];
for (const move of threeMoveComeback) {
  assert.equal(outcome(history, true), null);
  history.push(apply(history.at(-1), move, true));
}
const winner = outcome(history, true);
assert([1, 2].includes(winner));
const counts = history.map(s => s.b.filter(x => x === winner).length);
const trough = counts.indexOf(1);
assert(trough !== -1 && counts.slice(trough + 1).some(n => n >= 3));

let seed = 17;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
let plies = 0;
for (let game = 0; game < 400; game++) {
  const states = [herdStart(HERD_THREE)];
  for (let i = 0; i < 200 && outcome(states, true) === null; i++) {
    const s = states.at(-1);
    const { options } = herdTurn(s);
    if (!options.length) break;
    const move = options[Math.floor(random() * options.length)];
    const next = apply(s, move, true);
    assert.equal(next.rules, HERD_THREE);
    assert.equal(next.b.filter(Boolean).length, 10);
    for (const side of [1, 2]) assert(next.b.includes(side));
    states.push(next);
    plies++;
  }
}
console.log(`PASS: RHG-014, ${threeMoveComeback.length}-ply comeback, winner ${winner}; 400 games / ${plies} simulated plies`);
