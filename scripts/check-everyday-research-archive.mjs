import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fields, plan } from '../everyday-research/archive/model.mjs';

const { defaults, tests } = JSON.parse(readFileSync(new URL(
  '../everyday-research/archive/research-data.json', import.meta.url
)));
const scenario = overrides => plan({ ...defaults, ...overrides });

for (const { overrides, expected } of tests) {
  const actual = scenario(overrides);
  assert.ok(actual, JSON.stringify(overrides));
  for (const [key, value] of Object.entries(expected)) {
    // Money fixtures are display values. The model retains full precision.
    const observed = key.endsWith('Cost') ? Number(actual[key].toFixed(2)) : actual[key];
    assert.equal(observed, value, `${key}: ${JSON.stringify(overrides)}`);
  }
}

let boundaries = 0;
function reject(overrides) {
  assert.equal(scenario(overrides), null, JSON.stringify(overrides));
  boundaries++;
}
for (const field of Object.keys(fields)) {
  for (const bad of [undefined, '', '0', -1, NaN, Infinity, -Infinity]) reject({ [field]: bad });
}
for (const overrides of [
  { years: 0 }, { years: 51 }, { years: 1.5 },
  { cycle: 0 }, { cycle: 11 }, { cycle: 1.5 },
  { rate: 5.01 }, { cloudTB: 0 }, { diskTB: 0 },
  { growth: Number.MAX_VALUE }, { monthly: Number.MAX_VALUE },
  { disk: Number.MAX_VALUE }, { cloudTB: Number.MAX_VALUE }, { diskTB: Number.MAX_VALUE },
  { diskTB: Number.MIN_VALUE }, { initial: Number.MAX_VALUE },
]) reject(overrides);

assert.equal(scenario({ initial: 0, growth: 0, years: 1, cycle: 10 }).localCost, 300);
assert.equal(scenario({ years: 50, cycle: 1 }).localCost, 15000);
assert.equal(scenario({ initial: 0, growth: 200, years: 6, diskTB: 1 }).localCost, 900);
assert.equal(scenario({}).noHeadroom, true);
assert.equal(scenario({ growth: 51 }).noHeadroom, false);
const escalating = scenario({ years: 2, rate: 5 });
assert.ok(Math.abs(escalating.cloudCost - 319.554) < 1e-10);
assert.equal(escalating.combinedCost, escalating.cloudCost + escalating.localCost);
console.log(`ER-002: ${tests.length} JSON cases and ${boundaries + 7} additional input and calculation assertions passed.`);
