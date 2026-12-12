import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { annual, parseDecimal, risk } from '../everyday-research/repair/model.mjs';

const data = JSON.parse(readFileSync(new URL('../everyday-research/repair/research-data.json', import.meta.url)));
const a = (years, repair = 250, energy = 100) => annual(repair, years, energy, 30, 1000, 12, 70, 10);
const r = (p, repair = 250, old = 130, residual = 400) => risk(repair, 1000, residual, old, 80, p, 4);
const baseline = r(0.8);
const observed = {
  annual_old_4: a(4).repairCost, annual_old_8: a(8).repairCost, annual_new: a(4).replaceCost,
  life_threshold: a(4).threshold, direct: baseline.direct, success: baseline.success, failure: baseline.failure,
  expected_p80: baseline.expected, savings_p80: baseline.savings, threshold_p: baseline.threshold,
  expected_p0: r(0).expected, expected_p1: r(1).expected, expected_threshold: r(baseline.threshold).expected,
  threshold_impossible: r(0.8, 500).threshold, zero_repair_p0: r(0, 0).expected,
  negative_benefit_expected: r(0.8, 250, 270).expected,
};
assert.deepEqual(Object.keys(observed).sort(), Object.keys(data.tests).sort());
for (const [key, expected] of Object.entries(data.tests)) {
  assert.ok(Math.abs(observed[key] - expected) <= 1e-9, key);
}
assert.equal(r(1, 250, 230).threshold, null);
assert.equal(r(1, 250, 270).threshold, null);
assert.equal(a(0), null);
assert.equal(r(0.8, 250, 130, 1100), null);
assert.equal(r(1.2), null);
assert.equal(r(0, -1), null);

let extra = 0;
function equal(actual, expected) {
  assert.equal(actual, expected);
  extra++;
}
equal(a(8).savings > 0, true);
equal(a(4).savings < 0, true);
equal(a(7.5).savings, 0);
equal(a(8, 0).status, 'lifeAlways');
equal(annual(0, 1, 50, 30, 0, 1, 70, 10).status, 'lifeTie');
equal(annual(1, 1, 50, 30, 0, 1, 70, 10).status, 'lifeNever');
equal(a(8, 0, 150).status, 'lifeNever');
equal(r(0.8, 500).status, 'riskImpossible');
equal(r(1, 400).status, 'riskCertainty');
equal(r(1, 400).savings, 0);
equal(r(0.8, 0, 230).status, 'riskTie');
equal(r(0, 0, 270).status, 'riskZeroTie');
equal(r(0.5, 0, 270).savings < 0, true);
equal(r(0.8, 250, 270).savings, -378);
equal(r(0.8, 250, 270).status, 'riskNever');
equal(r(0.625).savings, 0);
equal(risk(0, 0, 0, 0, 0, 0, 5), null);
for (const [model, values] of [[annual, Object.values(data.annual_defaults)],
  [risk, [250, 1000, 400, 130, 80, 0.8, 4]]]) {
  for (const index of values.keys()) {
    for (const invalid of ['', undefined, null, '5', -1, NaN, Infinity, -Infinity]) {
      const args = values.slice();
      args[index] = invalid;
      equal(model(...args), null);
    }
  }
}
equal(a(-1), null);
equal(annual(0, 1, 0, 0, 10, 0, 0, 0), null);
equal(annual(Number.MAX_VALUE, 0.01, 0, 0, 0, 1, 0, 0), null);
equal(risk(Number.MAX_VALUE, 1000, 0, Number.MAX_VALUE, 80, 0.8, 4), null);
equal(parseDecimal('7,5', true), 7.5);
equal(parseDecimal('7.5', true), 7.5);
equal(parseDecimal('62,5', true), 62.5);
for (const value of ['', 'NaN', 'Infinity', '1e999', '-1', '1,000.50', '1 000']) {
  equal(Number.isNaN(parseDecimal(value, true)), true);
}
console.log(`ER-005: ${Object.keys(observed).length + 6} original and ${extra} additional assertions passed against the shipped JavaScript.`);
