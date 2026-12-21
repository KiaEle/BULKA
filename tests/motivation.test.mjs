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
test("Both languages cover all contexts and isolate opt-in language", () => {
  for (const lib of [ru, en]) {
    for (const event of [
      "meal",
      "start",
      "soon",
      "logged",
      "complete",
      "evening",
    ]) {
      for (const mode of ["silent", "calm", "coach", "rage"]) {
        for (const rough of [false, true]) {
          const pool = phrases(lib, { mode, rough }, event);
          if (mode === "silent") {
            assert.deepEqual(pool, []);
            continue;
          }
          assert.equal(new Set(pool).size, 3);
          assert.ok(
            pool.every(
              (s) =>
                s.trim() &&
                lib.rough[event].includes(s) === (rough && mode === "rage"),
            ),
          );
          assert.equal(
            pool,
            lib[rough && mode === "rage" ? "rough" : mode][event],
          );
        }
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
