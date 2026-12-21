import test from "node:test";
import assert from "node:assert/strict";
import { draft, validate } from "../src/profile/model.ts";
const basic = { ...draft(null), age: "18" };
test("Adults can leave optional fields empty, silent and flexible by default", () => {
  const { profile } = validate(basic);
  assert.equal(profile.meals, null);
  assert.equal(profile.mode, "silent");
  assert.equal(profile.weight, null);
  for (const age of ["", "17", "18.5", "121", "abc", "1e2"])
    assert.equal(validate({ ...basic, age }).error, "ageError");
});
test("Measurements, targets and meal count are validated", () => {
  const check = (fields) => validate({ ...basic, ...fields });
  assert.equal(
    check({ weight: "64,5", target: "70", meals: "6" }).profile.weight,
    64.5,
  );
  assert.equal(check({ height: "-1" }).error, "heightError");
  assert.equal(check({ weight: "0" }).error, "weightError");
  assert.equal(check({ weight: "68", target: "65" }).error, "targetError");
  for (const meals of ["0", "-2", "3.5", "25"])
    assert.equal(check({ meals }).error, "mealError");
  assert.equal(check({ mode: "coach", rough: true }).profile.rough, false);
});
test("Imperial values convert to metric and editing preserves precision", () => {
  const { profile } = validate({
    ...basic,
    units: "imperial",
    height: "70",
    weight: "155.5",
    target: "170",
    mode: "rage",
    rough: true,
  });
  assert.equal(profile.height, 177.8);
  assert.equal(profile.weight, 155.5 * 0.45359237);
  assert.deepEqual(validate(draft(profile), profile).profile, profile);
});

test("Switching from regular eating to gain rechecks a lower target", () => {
  const { profile } = validate({
    ...basic,
    goal: "regular",
    weight: "70",
    target: "65",
  });
  for (const goal of ["gain", "muscle"])
    assert.equal(
      validate({ ...draft(profile), goal }, profile).error,
      "targetError",
    );
});
