import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze, csv, csvCell, normalizeRecord, recordLimit } from '../everyday-research/space/model.mjs';

const data = JSON.parse(readFileSync(new URL('../everyday-research/space/research-data.json', import.meta.url)));
const compute = changes => analyze({ ...data.defaults, ...changes });
for (const { output, overrides, expected } of data.cases) {
  const actual = compute(overrides)[output];
  if (expected === null) assert.equal(actual, null);
  else assert.ok(Math.abs(actual - expected) <= 1e-9, JSON.stringify({ output, actual, expected }));
}
for (const invalid of data.invalid_cases) assert.equal(compute(invalid), null, JSON.stringify(invalid));

let extra = 0;
function check(actual, expected) {
  assert.deepEqual(actual, expected);
  extra++;
}
for (const key of Object.keys(data.defaults)) {
  for (const value of [Infinity, -Infinity, NaN, null, undefined, -1, '200']) check(compute({ [key]: value }), null);
}
check(compute({ h: Number.MAX_VALUE }), null);
check(compute({ r: Number.MAX_VALUE }), null);
check(compute({ a: 0.1, o: 0.1, f: 0.1 }).remaining, 0);
check(compute({ ds: 0, dm: 0, p: 150 }).payback, 0);
check(compute({ ds: 0, dm: 0, p: 0 }).payback, null);
check(compute({ f: 100, ds: 0, dm: 0 }).cash, 0);
check(compute({ f: 100, ds: 0, dm: 0 }).space, 7500);
check(compute({ dt: 0 }).timevalue, 0);
check(compute({}).annualtimevalue, 325);
check(recordLimit, 100);
for (const value of ['=1+1', '+x', '-3', '@a', '\tword', '\nword', '\rword', '  =x', '\uFEFF@x']) {
  check(csvCell(value), '"' + "'" + value + '"');
}
check(csv([['Séparé, 名', 'A "quote"'], ['plain', 0]]), '"Séparé, 名","A ""quote"""\r\n"plain","0"\r\n');
const record = { name: '<img>', quantity: 1, category: 'tools', room: '', last: '', footprint: null,
  practical: '', emotional: '', resale: 0, decision: 'keep', status: 'pending', outcome: '' };
check(normalizeRecord(record), record);
for (const override of [
  { name: '' }, { name: 'x'.repeat(121) }, { quantity: -1 }, { quantity: 1.5 }, { quantity: '1' },
  { category: 'invalid' }, { status: 'completed' }, { footprint: -1 }, { resale: Infinity }, { decision: '' },
]) check(normalizeRecord({ ...record, ...override }), null);
check(normalizeRecord({ ...record, status: 'completed', outcome: 'Kept' }).status, 'completed');
console.log(`ER-007: ${data.cases.length + data.invalid_cases.length} original cases and ${extra} additional assertions passed against shipped JavaScript.`);
