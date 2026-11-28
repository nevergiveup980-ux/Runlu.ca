import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createModel } from '../everyday-research/model.mjs';

const data = JSON.parse(readFileSync(new URL('../everyday-research/research-data.json', import.meta.url)));
const model = createModel(data);
for (const test of data.tests) {
  assert.deepEqual(model.calculate(test.r, test.d, test.e), {
    old: test.old,
    new: test.new,
    difference: test.new_minus_old,
    breakEven: test.break_even,
  });
}

assert.equal(model.maxSavings, 2400);
assert.deepEqual(model.calculate(0, 0, 0), { old: 22000, new: 29000, difference: 7000, breakEven: 1400 });
assert.deepEqual(model.calculate(0, 0, 1400), { old: 22000, new: 22000, difference: 0, breakEven: 0 });
assert.deepEqual(model.calculate(0, 0, 2400), { old: 22000, new: 17000, difference: -5000, breakEven: -1000 });
assert.deepEqual(model.calculate(0.5, 0.5, 0.5), { old: 22002.5, new: 28998, difference: 6995.5, breakEven: 1399.6 });
for (const args of [
  [-1, 0, 0], [0, -1, 0], [0, 0, -1], [0, 0, 2400.01], [0, 0, Infinity],
  [NaN, 0, 0], [0, undefined, 0], [0, 0, '0'], [Number.MAX_VALUE, 0, 0],
]) assert.equal(model.calculate(...args), null);
console.log(`ER-001: ${data.tests.length} JSON scenarios and 14 boundary assertions passed.`);
