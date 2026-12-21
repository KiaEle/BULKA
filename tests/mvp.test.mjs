import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { draft, validate } from "../src/profile/model.ts";
import { calculate } from "../src/nutrition.ts";
import { migrate, storage } from "../src/db/storage.ts";
import { diary, dailySummary } from "../src/db/diary.ts";
import { weightLog } from "../src/weight.ts";
import { defaults, plan, upcoming } from "../src/reminderPlan.ts";
import { recipeIdeas, snapshot } from "../src/catalog.ts";
import nutrients from "../src/nutrients.json" with { type: "json" };

test("Upgrade a populated v4 diary, reopen it and reconcile meals, weight and reminders", () => {
  const dir = mkdtempSync(join(tmpdir(), "bulka-mvp-"));
  const file = join(dir, "sample.db");
  let db = new DatabaseSync(file);
  const io = {
    execSync: (s) => db.exec(s),
    getFirstSync: (s, ...v) => db.prepare(s).get(...v),
    getAllSync: (s, ...v) => db.prepare(s).all(...v),
    runSync: (s, ...v) => {
      const result = db.prepare(s).run(...v);
      return { ...result, lastInsertRowId: result.lastInsertRowid };
    },
  };
  try {
    migrate(io);
    // Recreate the preceding schema in this disposable file only.
    db.exec(
      "DROP INDEX entry_meal; DROP INDEX entry_food; DROP INDEX meal_day_name; PRAGMA user_version=4;",
    );
    const account = storage(io),
      log = diary(io);
    const day = "2025-03-05",
      now = new Date(2025, 2, 5, 7, 0);
    const { profile } = validate({
      ...draft(null),
      age: "30",
      height: "175",
      weight: "70",
      target: "75",
      meals: "5",
      activity: "low",
      nickname: "O'Neil 🍞",
      mode: "calm",
    });
    account.saveProfile(profile, "ru");
    account.saveNutrition(calculate(profile, "male", null).plan);
    const dish = recipeIdeas[0];
    log.favoriteDish(dish, true);
    const id = log.schedule({
      day,
      meal: "breakfast",
      time: "08:15",
      dish: dish.key,
      servings: 1.5,
    });
    const schedule = plan({ ...defaults(5), enabled: true, smart: true });
    const breakfast = () =>
      upcoming(schedule, now, log.entries(day), log.plans(day)).find(
        (r) => r.at === new Date(2025, 2, 5, 8, 0).getTime(),
      );
    assert.equal(breakfast().dish, dish.key);
    const entry = log.eat(id, snapshot(dish, nutrients, "Toast"));
    assert.equal(breakfast(), undefined);
    db.close();
    db = new DatabaseSync(file);
    migrate(io);
    migrate(io);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, 5);
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM sqlite_master WHERE type='index' AND name IN ('entry_meal','entry_food','meal_day_name')",
        )
        .get().n,
      3,
    );
    assert.deepEqual(account.profile(), profile);
    assert.deepEqual(log.favorites(), [dish.id]);
    assert.equal(account.language(), "ru");
    assert.equal(log.plans(day)[0].entry_id, entry);
    assert.equal(log.plans(day)[0].servings, 1.5);
    assert.equal(breakfast(), undefined);
    const summary = () => dailySummary(log.entries(day), account.nutrition());
    assert.equal(summary().target.kcal, 2853);
    assert.equal(summary().balance, 2187.6);
    assert.throws(() => log.eat(id, snapshot(dish, nutrients, "Toast")));
    log.remove(entry);
    assert.equal(breakfast().dish, dish.key);
    assert.equal(summary().balance, 2853);
    weightLog(io).save(day, 71, day);
    assert.equal(account.profile().weight, 71);
    assert.equal(summary().target, null);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
  } finally {
    if (db.isOpen) db.close();
    rmSync(dir, { recursive: true });
  }
});
