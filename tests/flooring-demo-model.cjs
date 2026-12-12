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
  assert.throws(() => run("advance", {sources: [99]}), /invalid/);
  assert.equal(stage(), 2);
  run("advance", {sources:[1]});
  run("advance", {quantities:[5]});
  assert.equal(stage(), 3);
  assert.equal(stock(), start + 5);
  assert.throws(() => run("advance", {quantities:[8]}), /invalid/);
  run("advance", {quantities:[7]});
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

test("a multi-line job supports two suppliers and existing stock", () => {
  let state = initial();
  const run = (type, values) => { state = apply(state, {type, id:1, values}); };
  run("jobs", {customer:1, lines:[
    {material:1, quantity:4, unit:1000, area:"Demo room"},
    {material:2, quantity:2, unit:1500},
    {material:1, quantity:1, unit:2000}
  ]});
  run("advance");
  run("advance");
  run("advance", {sources:[1,2,0]});
  run("advance", {quantities:[2,2,0]});
  assert.equal(state.jobs[0].stage, 3);
  assert.deepEqual(state.materials.map(item => item.stock), [26,18]);
  assert.throws(() => apply(state, {type:"materials", id:1, values:{name:"Demo plank", stock:2}}), /shortStock/);
  run("advance", {quantities:[2,0,0]});
  assert.equal(state.jobs[0].stage, 4);
  run("advance", {date:"2026-12-20"});
  assert.deepEqual(state.materials.map(item => item.stock), [23,16]);
  assert.equal(total(state.jobs[0]), 9000);
});
