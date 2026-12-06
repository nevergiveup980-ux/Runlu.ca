import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { annualBase, project, audit } from '../everyday-research/expenses/model.mjs';

const data = JSON.parse(readFileSync(new URL(
  '../everyday-research/expenses/research-data.json', import.meta.url
)));
const defaults = data.defaults;
const base = annualBase(defaults.monthly, defaults.annual_extra);
const display = values => values.map(value => Number(value.toFixed(2)));
assert.equal(base, 1920);
assert.deepEqual(project(base, defaults.annual_growth_fraction, defaults.years, defaults.reduction_fraction),
  [19200, 14400, 4800]);

for (const test of data.projection_tests) {
  assert.deepEqual(display(project(test.annual_base, test.growth_fraction, test.years, test.reduction_fraction)),
    test.expected_total_optimized_saving);
}
for (const test of data.audit_tests) {
  const result = audit(test.rows, test.one_time);
  assert.deepEqual(result, [...test.expected, test.expected[2] * 10]);
}

let boundary = 0;
function check(actual, expected) {
  assert.deepEqual(actual, expected);
  boundary++;
}
for (const value of ['', undefined, null, '0', -1, NaN, Infinity, -Infinity]) {
  check(annualBase([value, ...defaults.monthly.slice(1)], 0), null);
  check(annualBase(defaults.monthly, value), null);
  check(project(value, 0, 10, 0), null);
  check(project(base, value, 10, 0), null);
  check(project(base, 0, value, 0), null);
  check(project(base, 0, 10, value), null);
  check(audit([[value, 12, 'keep', 0]], 0), null);
  check(audit([[1, value, 'keep', 0]], 0), null);
  check(audit([[1, 12, 'rotate', value]], 0), null);
  check(audit([], value), null);
}
for (const n of [0, 31, 1.5]) check(project(base, 0, n, 0), null);
for (const n of [0, 3, 6, 13, 1.5]) check(audit([[10, n, 'keep', 0]], 0), null);
check(audit([[10, 12, 'unknown', 0]], 0), null);
check(project(base, 0.10001, 1, 0), null);
check(project(base, 0.1, 1, 1.00001), null);
check(project(base, 0.1, 1, 1), [base, 0, base]);
check(annualBase([], 0), null);
check(annualBase(defaults.monthly, 120), 2040);
check(annualBase([Number.MAX_VALUE, ...defaults.monthly.slice(1)], 0), null);
check(project(Number.MAX_VALUE, 0.1, 30, 0), null);
check(audit([[Number.MAX_VALUE, 12, 'keep', 0]], 0), null);
check(audit([[Number.MAX_VALUE, 1, 'cancel', 0]], 0), null);
check(audit([], 0), [0, 0, 0, 0, 0]);
check(audit([[0, 2, 'keep', 0]], 0), [0, 0, 0, 0, 0]);
check(audit([[100, 1, 'cancel', 0], [9, 4, 'cancel', 0]], 20), [136, 0, 136, 116, 1360]);
check(audit([[20, 12, 'consolidate', 150], [50, 2, 'consolidate', 0], [10, 4, 'keep', 0]], 5),
  [380, 190, 190, 185, 1900]);
check(audit([[100, 1, 'keep', NaN], [50, 1, 'cancel', undefined]], 0), [150, 100, 50, 50, 500]);
const unrounded = project(1920.123, 0.03, 2, 0.25);
check(unrounded[0], 1920.123 + 1920.123 * 1.03);
check(unrounded[2], unrounded[0] - unrounded[1]);
console.log(`ER-003: ${data.projection_tests.length} projection and ${data.audit_tests.length} audit fixtures, two default assertions and ${boundary} boundary/calculation assertions passed.`);
