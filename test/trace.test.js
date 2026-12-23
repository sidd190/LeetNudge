import assert from "node:assert/strict";
import test from "node:test";
import { makeTrace } from "../extension/trace.js";

test("lookup reports the first pair from distinct indices", () => {
  for (let seed = 0; seed < 100; seed++) {
    const { values, target, steps } = makeTrace("lookup", seed);
    const expected = values.findIndex((value, index) => values.slice(0, index).includes(target - value));
    assert.equal(steps.at(-1).index, expected);
    const [first, second] = steps.at(-1).pair;
    assert.ok(first < second);
    assert.equal(values[first] + values[second], target);
    assert.ok(steps.slice(0, -1).every((step) => step.answer === "save"));
  }
});

test("stack traces cover paired and mismatched brackets", () => {
  for (let seed = 0; seed < 12; seed++) {
    const trace = makeTrace("stack", seed);
    assert.deepEqual(trace.steps.map((step) => step.answer), seed % 2 ? ["push", "push", "reject"] : ["push", "push", "pop", "pop"]);
  }
});

test("search traces converge on existing and absent values", () => {
  for (let seed = 0; seed < 20; seed++) {
    const { values, target, steps } = makeTrace("search", seed);
    let length = values.length + 1;
    for (const { index, lo, hi } of steps) {
      assert.ok(lo <= index && index <= hi);
      assert.ok(hi - lo + 1 < length);
      length = hi - lo + 1;
    }
    const last = steps.at(-1);
    assert.equal(last.answer === "found", values.includes(target));
    if (last.answer === "found") assert.equal(values[last.index], target);
  }
  assert.throws(() => makeTrace("constructor"), /Unknown trace lab/);
});
