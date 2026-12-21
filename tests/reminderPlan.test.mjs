import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeSettings,
  defaults,
  plan,
  quiet,
  upcoming,
} from "../src/reminderPlan.ts";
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

const morning = new Date(2026, 11, 21, 7, 30);
const weekly = plan({ ...defaults(6), enabled: true });
const lunch = {
  meal: "lunch",
  day: "2026-12-21",
  time: "13:30",
  dish: "toast",
  skipped: 0,
  entry_id: null,
};
const today = (rows) =>
  rows.filter((r) => new Date(r.at).toDateString() === morning.toDateString());
test("Manual lunch cancels today only, deleting the entry restores it", () => {
  const items = upcoming(
    weekly,
    morning,
    [{ meal: "lunch", entryId: 1 }],
    [lunch],
  );
  assert.equal(today(items).length, 5);
  assert.equal(
    new Date(items.find((i) => i.slot === "lunch").at).getDate(),
    22,
  );
  const restored = today(upcoming(weekly, morning, [], [lunch])).find(
    (i) => i.slot === "lunch",
  );
  assert.equal(restored.dish, "toast");
  assert.equal(new Date(restored.at).getHours(), 13);
});
test("A linked snack skips just the nearest snack and never a second one", () => {
  const snack = { ...lunch, meal: "snack", time: "15:50", entry_id: 42 };
  const items = upcoming(
    weekly,
    morning,
    [{ meal: "snack", entryId: 42 }],
    [snack],
  );
  assert.deepEqual(
    today(items)
      .filter((i) => i.slot === "snack")
      .map((i) => i.hour),
    [11, 21],
  );
});
test("Skip planned lunch, unless another active dish remains", () => {
  const skipped = { ...lunch, skipped: 1 };
  assert.equal(today(upcoming(weekly, morning, [], [skipped])).length, 5);
  const next = today(
    upcoming(weekly, morning, [], [skipped, { ...lunch, dish: "pasta" }]),
  );
  assert.equal(next.find((i) => i.slot === "lunch").dish, "pasta");
});
test("Queue stays bounded, rolls into next year and preserves weekly weight", () => {
  const s = defaults(6);
  s.enabled = true;
  s.times[6] = "07:30";
  const now = new Date(2026, 11, 31, 20, 30);
  const items = upcoming(plan(s), now, [], []);
  assert.equal(items.length, 56);
  assert.equal(
    items.filter((i) => i.at === undefined && i.slot === "logWeight").length,
    7,
  );
  assert.ok(items.every((i) => i.slot === "logWeight" || i.at > now.getTime()));
  assert.equal(new Date(items.at(-1).at).getFullYear(), 2027);
});

test("Persisted schedules reject invalid weekdays, slot counts and blank boundaries", () => {
  const s = { ...defaults(), enabled: true };
  for (const patch of [
    { days: [0] },
    { days: [8] },
    { days: [1, 1] },
    { days: [1.5] },
    { times: ["08:00"] },
    { times: [...s.times, "18:00"] },
    { from: "" },
  ])
    assert.throws(() => plan({ ...s, ...patch }));
});

test("Corrupted settings do not crash the screen or turn reminders on", () => {
  for (const value of [
    "{",
    "null",
    "[]",
    JSON.stringify({ ...defaults(), enabled: "false" }),
    JSON.stringify({ ...defaults(), enabled: true, times: [null] }),
  ])
    assert.equal(decodeSettings(value), null);
  for (const s of [defaults(), { ...defaults(), enabled: true, smart: true }])
    assert.deepEqual(decodeSettings(JSON.stringify(s)), s);
});
