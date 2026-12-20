import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate, storage } from "../src/db/storage.ts";
import { draft, validate, factors } from "../src/profile/model.ts";
import { weightLog, startOf, series, goalProgress } from "../src/weight.ts";
import { calculate } from "../src/nutrition.ts";
const today = "2026-12-20";
test("A gain target reached before tracking is not treated as a loss target", () => {
  assert.equal(goalProgress(75, 74, 70, true), 100);
  assert.equal(goalProgress(75, 68, 70, true), null);
  assert.equal(goalProgress(65, 69.99, 70, true), 99);
});
function open(file = ":memory:") {
  const db = new DatabaseSync(file);
  const io = {
    execSync: (s) => db.exec(s),
    getFirstSync: (s, ...v) => db.prepare(s).get(...v),
    getAllSync: (s, ...v) => db.prepare(s).all(...v),
    runSync: (s, ...v) => db.prepare(s).run(...v),
  };
  migrate(io);
  return { db, log: weightLog(io), repo: storage(io) };
}
test("Weight dates, duplicate and invalid measurements", () => {
  const { db, log } = open();
  try {
    log.save(today, 70, today);
    for (const day of [today, "2026-12-21", "2026-02-29", "not-a-date"])
      assert.throws(() => log.save(day, 71, today));
    for (const kg of [0, -5, Infinity, NaN, 1001])
      assert.throws(() => log.save("2026-12-19", kg, today));
    assert.equal(log.all().length, 1);
  } finally {
    db.close();
  }
});
test("Reopen and sync latest weight, preserve undated profile and invalidate only affected nutrition targets", () => {
  const dir = mkdtempSync(join(tmpdir(), "bulka-weight-"));
  const file = join(dir, "test.db");
  let app = open(file);
  try {
    const { profile } = validate({
      ...draft(null),
      age: "28",
      weight: "65",
      target: "70",
    });
    app.repo.saveProfile(profile);
    const { plan } = calculate(profile, null, 2200);
    app.repo.saveNutrition(plan);
    app.log.save(today, 70, today);
    assert.equal(app.repo.nutrition().stale, true);
    app.repo.saveNutrition(plan);
    app.log.save("2026-12-18", 68, today);
    assert.equal(app.repo.nutrition().stale, false);
    app.db.close();
    app = open(file);
    const p = app.repo.profile();
    assert.equal(p.weight, 70);
    assert.ok(validate(draft(p), p).profile);
    app.repo.saveProfile({ ...p, nickname: "Test" });
    const [old, latest] = app.log.all();
    app.log.save("2026-12-17", 71, today, latest.id);
    assert.equal(app.repo.profile().weight, 68);
    app.log.remove(old.id);
    assert.equal(app.repo.profile().weight, 71);
    app.log.remove(latest.id);
    assert.equal(app.repo.profile().weight, 65);
  } finally {
    if (app.db.isOpen) app.db.close();
    rmSync(dir, { recursive: true });
  }
});
test("Windows include today, leap dates and year boundaries", () => {
  assert.equal(startOf("2026-01-03", "sevenDays"), "2025-12-28");
  assert.equal(startOf("2024-03-31", "oneMonth"), "2024-03-01");
  assert.equal(startOf("2026-02-10", "threeMonths"), "2025-11-11");
  assert.equal(series([], today, "allTime"), null);
});
test("Actual date spacing, weekly slope, flat series and goal limits", () => {
  const points = [
    { day: "2026-12-10", kg: 60 },
    { day: "2026-12-12", kg: 61 },
    { day: today, kg: 65 },
  ];
  const result = series(points, today, "allTime");
  assert.equal(result.delta, 5);
  assert.equal(result.weekly, 3.5);
  assert.equal(result.locations[1].x, 0.2);
  assert.equal(series(points, today, "sevenDays").weekly, null);
  const flat = series(
    points.map((p) => ({ ...p, kg: 66 })),
    today,
    "oneMonth",
  );
  assert.equal(flat.weekly, 0);
  assert.equal(flat.locations[1].y, 0.5);
  assert.equal(goalProgress(60, 65, 70), 50);
  assert.equal(goalProgress(60, 71, 70), 100);
  assert.equal(goalProgress(60, 55, 70), 0);
  assert.equal(goalProgress(60, 60, 60), null);
  assert.equal(150 * factors("imperial").weight, 68.0388555);
});
