import { compactLayout } from "../src/layoutRules.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { scenario, phrases, draw } from "../src/motivation.ts";
import ru from "../src/i18n/motivation.ru.json" with { type: "json" };
import en from "../src/i18n/motivation.en.json" with { type: "json" };

test("Motivation respects local time, day and completed goals", () => {
  const day = "2026-12-20";
  const at = (time, balance = null, count = 0, hour = 12, date = day) =>
    scenario(
      balance,
      count,
      day,
      new Date(2026, 11, 20, hour),
      time ? { day: date, time } : null,
    );
  assert.equal(at(), "start");
  assert.equal(at("12:31", 100, 1), "logged");
  assert.equal(at("12:30"), "soon");
  assert.equal(at("12:00"), "soon");
  assert.equal(at("11:59"), "start");
  assert.equal(at("12:01", null, 0, 12, "2026-12-21"), "start");
  assert.equal(at(null, null, 1, 20), "evening");
  assert.equal(at("20:20", 0, 2, 20), "complete");
  assert.equal(at(null, -1), "complete");
});
test("Legacy voices use the same deals and silent profiles stay silent", () => {
  assert.deepEqual(Object.keys(ru), Object.keys(en));
  for (const event of [
    "meal",
    "start",
    "soon",
    "logged",
    "complete",
    "evening",
  ]) {
    assert.equal(ru[event].length, en[event].length);
    for (const lib of [ru, en]) {
      assert.ok(lib[event].length >= 3 && lib[event].every((s) => s.trim()));
      assert.equal(new Set(lib[event]).size, lib[event].length);
      for (const rough of [false, true]) {
        assert.deepEqual(phrases(lib, { mode: "silent", rough }, event), []);
        for (const mode of ["calm", "coach", "rage"])
          assert.equal(phrases(lib, { mode, rough }, event), lib[event]);
      }
    }
  }
});
test("Another message skips the current phrase", () => {
  for (let i = 0; i < 3; i++) {
    const j = draw(3, i);
    assert.ok(j >= 0 && j < 3 && i !== j);
  }
  assert.equal(draw(1, 0), 0);
});

test("Macro labels stack on compact screens and with large type", () => {
  for (const width of [320, 375, 390, 430, 768]) {
    assert.equal(compactLayout(width, 1), width < 338);
    assert.equal(compactLayout(width, 2), true);
  }
  assert.equal(compactLayout(390, 1.3), true);
  assert.equal(compactLayout(430, 1.25), false);
});
