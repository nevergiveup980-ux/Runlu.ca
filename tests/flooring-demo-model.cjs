const assert = require("node:assert/strict");
const {test} = require("node:test");
require("../flooring-demo/language.js");
require("../flooring-demo/model.js");
const {initial, apply, total} = FlooringDemoModel;

test("a single job retains identity and value through receiving, installation and partial payment", () => {
  let state = initial();
  const run = (type, values = {}) => { state = apply(state, {type, id:1, values}); };
  const stage = () => state.jobs[0].stage;
  const stock = () => state.materials[0].stock;
  const start = stock();
  run("advance");
  run("advance");
  assert.throws(() => run("advance", {supplier: 99}), /invalid/);
  assert.equal(stage(), 2);
  run("advance", {supplier:1});
  run("advance");
  assert.equal(stock(), start + 12);
  assert.throws(() => run("advance", {date:""}), /invalid/);
  run("advance", {date:"2026-12-20"});
  assert.equal(stock(), start);
  run("advance");
  assert.throws(() => run("advance", {amount: total(state.jobs[0]) + 1}), /invalid/);
  run("advance", {amount:100});
  assert.equal(stage(), 6);
  run("advance", {amount:total(state.jobs[0]) - 100});
  assert.equal(stage(), 7);
  assert.equal(state.jobs[0].received, total(state.jobs[0]));
  assert.throws(() => run("advance", {amount: 1}), /invalid/);
  assert.throws(() => run("jobsDelete"), /linked/);
  assert.throws(() => run("customersDelete"), /linked/);
  assert.throws(() => run("materialsDelete"), /linked/);
  assert.throws(() => run("suppliersDelete"), /linked/);
});

test("all interface keys have a value in all five locales", () => {
  const {words, locales, translate} = FlooringDemoLanguage;
  for (const key of Object.keys(words)) {
    assert.equal(words[key].length, locales.length);
    for (const locale of locales) {
      assert.ok(translate(key, locale).trim());
      assert.notEqual(translate(key, locale), key);
    }
  }
});
