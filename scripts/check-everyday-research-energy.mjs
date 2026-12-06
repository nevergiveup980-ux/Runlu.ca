import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createModels, maximum, parseInput, validInput } from '../everyday-research/energy/model.mjs';

const data = JSON.parse(readFileSync(new URL('../everyday-research/energy/research-data.json', import.meta.url)));
const { bill, standby, payback } = createModels(data.days_per_year);
const models = { bill, standby, payback };
for (const test of data.tests) {
  const result = models[test.model](...test.inputs);
  if (test.invalid) {
    assert.equal(result, null, JSON.stringify(test));
    continue;
  }
  assert.ok(result, JSON.stringify(test));
  for (const [key, expected] of Object.entries(test.expected)) {
    if (expected === null) assert.equal(result[key], null);
    else assert.ok(typeof result[key] === 'number' && Math.abs(result[key] - expected) < 1e-8, JSON.stringify({ test, key, result }));
  }
}

let additional = 0;
function check(actual, expected) {
  assert.deepEqual(actual, expected);
  additional++;
}

for (const [model, defaults] of [
  [bill, [300, 100, 0.2, 800, 0, 10]],
  [standby, [30, 24, 0.15, 10]],
  [payback, [30, 24, 2, 0.15, 80, 0, 10]],
]) {
  for (const index of defaults.keys()) {
    for (const invalid of ['', undefined, null, '0', -1, NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      const args = defaults.slice();
      args[index] = invalid;
      check(model(...args), null);
    }
  }
  for (const years of [0, 1.5, 31]) check(model(...defaults.slice(0, -1), years), null);
}
for (const [type, limit] of Object.entries(maximum)) {
  check(validInput(type, limit), true);
  check(validInput(type, limit + 1), false);
}
check(bill(300, 100, 0.2, 0, 0, 1).status, 'noInvestment');
check(bill(300, 100, 0.2, 480, 0, 1).status, 'withinLife');
check(bill(300, 100, 0.2, 800, 0, 1).status, 'overLife');
check(bill(300, 100, 0.2, 0, 480, 1).status, 'noPayback');
check(bill(300, 100, 0.2, 0, 500, 1).annual, -20);
check(bill(0.1, 0, 0.1, 1, 0.12, 1).annual, 0);
check(standby(0, 24, 0, 30).total, 0);
check(payback(0, 24, 2, 0.15, 80, 0, 10).status, 'noPayback');
check(payback(30, 10, 12.5, 0.15, 80, 0, 10).annual, 0);
check(payback(30, 24, 2, 0.15, 80, 0, 1).status, 'overLife');
check(payback(30, 24, 2, 0.15, 0, 0, 10).status, 'noInvestment');
check(payback(30, 24, 2, 0.15, 80, 36.792, 10).status, 'noPayback');
check(payback(30, 24, 2, 0.15, 80, 36.7920001, 10).annual < 0, true);
check(parseInput('0,15', ',', 'rate'), 0.15);
check(parseInput('0.15', ',', 'rate'), 0.15);
check(parseInput('0.15', '.', 'rate'), 0.15);
check(parseInput(' 20,5 ', ',', 'fraction'), 0.205);
check(parseInput('100', '.', 'fraction'), 1);
for (const input of ['', ' ', 'NaN', 'Infinity', '-0.1', '0x20', '5e2', '1 000', '1.234,56', '1,2,3', '0,15']) {
  check(Number.isNaN(parseInput(input, '.', 'money')), true);
}
for (const input of ['0', '31', '1,5', '2e0']) {
  check(Number.isNaN(parseInput(input, ',', 'years')), true);
}
console.log(`ER-004: ${data.tests.length} supplied cases and ${additional} additional assertions passed against shipped JavaScript.`);
