import test from "node:test";
import assert from "node:assert/strict";
import { calculate, estimate } from "../src/nutrition.ts";
const input = {
  age: 30,
  height: 175,
  weight: 70,
  activity: "low",
  goal: "gain",
};
test("DRI references at 175 cm and 70 kg, all supported activity levels", () => {
  for (const [age, eq, expected] of [
    [18, "male", [2836, 3033, 3346]],
    [18, "female", [2345, 2588, 2768]],
    [30, "male", [2553, 2755, 2935]],
    [30, "female", [2195, 2370, 2508]],
  ]) {
    ["low", "medium", "high"].forEach((activity, i) =>
      assert.equal(
        estimate({ ...input, age, activity }, eq).maintenance,
        expected[i],
      ),
    );
  }
  assert.equal(estimate({ ...input, age: 19 }, "male").maintenance, 2672);
});
test("Surplus is separate from maintenance and not applied to regular eating", () => {
  assert.equal(calculate(input, "male", null).plan.kcal, 2853);
  assert.equal(
    calculate({ ...input, goal: "regular" }, "male", null).plan.kcal,
    2553,
  );
  assert.equal(
    calculate({ ...input, goal: "muscle" }, "female", null).plan.kcal,
    2495,
  );
});
test("Missing or unsupported inputs never yield an automatic plan", () => {
  for (const fields of [
    { age: 17 },
    { age: 101 },
    { weight: null },
    { weight: NaN },
    { height: Infinity },
    { height: 0 },
    { activity: null },
  ])
    assert.ok(calculate({ ...input, ...fields }, "male", null).error);
  assert.equal(calculate(input, null, null).error, "needInputs");
});
test("Manual plan, energy bounds and percentages", () => {
  const { plan } = calculate(input, null, 2400);
  assert.deepEqual([plan.protein, plan.fat, plan.carbs], [120, 80, 300]);
  for (const n of [1499, 4501, NaN, 2400.5])
    assert.equal(calculate(input, null, n).error, "energyError");
  for (const n of [2552, 3054])
    assert.equal(calculate(input, "male", n).error, "surplusError");
  assert.equal(calculate(input, "male", 3053).plan.kcal, 3053);
  assert.equal(calculate(input, null, 2400, 25, 30).plan.carbs, 270);
  for (const [p, f] of [
    [30, 35],
    [0, 30],
    [20, 20],
    [20.1, 30],
  ])
    assert.equal(calculate(input, null, 2400, p, f).error, "macroError");
});
