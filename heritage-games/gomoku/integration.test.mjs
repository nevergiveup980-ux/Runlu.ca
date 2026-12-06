import assert from 'node:assert/strict';
import { coordinate, intersection, point, size } from './board.mjs';
import { newBoard, play } from './engine.mjs';
import { copy, lessonPrompts, lessonTitles, locales } from './language.mjs';

for (let i = 0; i < 225; i++) {
  assert.equal(intersection(...point(i)), i);
}
for (const [x, y] of [[0, 0], [2, 20], [20, 2], [size - 2, 20], [20, size - 2]]) {
  assert.equal(intersection(x, y), -1);
}
assert.equal(coordinate(0), 'A1');
assert.equal(coordinate(224), 'O15');
assert.equal(intersection(29, 29), 0);
assert.equal(intersection(31, 31), 16);

const tie = newBoard().map((_, i) => ((i % 15) + 2 * Math.floor(i / 15)) % 4 < 2 ? 1 : 2);
const last = tie[224];
tie[224] = 0;
assert.deepEqual(play(tie, 224, last)?.win, []);
assert.equal(play(tie, 224, last)?.draw, true);

for (const row of [...Object.values(copy), ...lessonPrompts, ...lessonTitles]) {
  assert.equal(row.length, locales.length);
  assert(row.every(value => typeof value === 'string' && value.trim()));
}
console.log('PASS 225 intersections, edge rounding, draw, and all four locale columns');
