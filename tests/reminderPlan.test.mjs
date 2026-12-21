import test from "node:test";
import assert from "node:assert/strict";
import { defaults, plan, quiet } from "../src/reminderPlan.ts";
test("Reminders off by default, up to 6 meals plus weight, selected local weekdays only", () => {
  const s = defaults(6);
  assert.deepEqual(plan(s), []);
  s.enabled = true;
  s.times[6] = "07:30";
  assert.equal(plan(s).length, 49);
  s.days = [1, 2];
  assert.equal(plan(s).length, 14);
  assert.deepEqual(plan(s)[6], {
    weekday: 1,
    hour: 7,
    minute: 30,
    index: 6,
    slot: "logWeight",
  });
  for (let n = 1; n <= 6; n++)
    assert.equal(plan({ ...defaults(n), enabled: true }).length, n * 7);
});
test("Quiet intervals wrap at midnight, include start and exclude end", () => {
  for (const t of ["22:00", "23:59", "00:00", "06:59"])
    assert.ok(quiet(t, "22:00", "07:00"));
  assert.ok(!quiet("07:00", "22:00", "07:00"));
  assert.ok(!quiet("12:00", "12:00", "12:00"));
  const s = { ...defaults(), enabled: true, from: "12:00", until: "14:00" };
  assert.equal(plan(s).length, 14);
  assert.throws(() => plan({ ...s, from: "07:00", until: "20:00" }));
});
test("Reject empty, duplicate, malformed and impossible schedules", () => {
  const s = { ...defaults(), enabled: true };
  for (const times of [
    [],
    ["08:00", "08:00"],
    ["24:00"],
    ["23:60"],
    ["8:00"],
    [""],
  ])
    assert.throws(() => plan({ ...s, times }));
  assert.throws(() => plan({ ...s, days: [] }));
});
