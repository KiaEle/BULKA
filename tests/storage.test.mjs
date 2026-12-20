import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate, storage } from "../src/db/storage.ts";
import { draft, validate } from "../src/profile/model.ts";
import { calculate } from "../src/nutrition.ts";
function adapter(db) {
  return {
    execSync: (sql) => db.exec(sql),
    getFirstSync: (sql, ...params) => db.prepare(sql).get(...params),
    runSync: (sql, ...params) => db.prepare(sql).run(...params),
  };
}
test("Reopen SQLite, preserve settings and isolate the demo", () => {
  const dir = mkdtempSync(join(tmpdir(), "bulka-test-"));
  const path = join(dir, "test.db");
  let db = new DatabaseSync(path);
  try {
    migrate(adapter(db));
    const repo = storage(adapter(db));
    repo.saveLanguage("ru");
    repo.saveLanguage("en");
    const { profile } = validate({
      ...draft(null),
      age: "27",
      nickname: "Саша",
      weight: "66,3",
      target: "70",
      meals: "5",
      mode: "rage",
      rough: true,
    });
    repo.saveProfile(profile);
    const { plan } = calculate(profile, null, 2400);
    repo.saveNutrition(plan);
    repo.saveDemo("today", ["toast", "shake"]);
    db.close();
    db = new DatabaseSync(path);
    migrate(adapter(db));
    const restored = storage(adapter(db));
    assert.deepEqual(restored.profile(), profile);
    assert.deepEqual(restored.nutrition(), { ...plan, stale: false });
    restored.saveProfile({ ...profile, nickname: "B" });
    assert.equal(restored.nutrition().stale, false);
    restored.saveProfile({ ...profile, weight: 68 });
    assert.equal(restored.nutrition().stale, true);
    restored.saveNutrition(plan);
    restored.saveProfile({ ...profile, weight: 68, goal: "regular" });
    assert.equal(restored.nutrition().stale, true);
    assert.equal(restored.language(), "en");
    assert.deepEqual(restored.demo("today"), ["toast", "shake"]);
    assert.equal(restored.demo("tomorrow"), undefined);
    restored.saveDemo("today", []);
    assert.deepEqual(restored.demo("today"), []);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM meal_entry").get().n, 0);
    assert.throws(
      () =>
        db.exec("INSERT INTO meal_entry(meal_id,food_id,grams) VALUES(1,1,1)"),
      /FOREIGN KEY/,
    );
    assert.throws(() => restored.saveLanguage("other"), /CHECK/);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});
test("Upgrade stage 04, edit a profile and roll back all four tables on failure", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const io = adapter(db);
    migrate(io);
    const repo = storage(io);
    repo.saveLanguage("ru");
    repo.saveDemo("today", ["toast"]);
    db.exec(
      `DROP TABLE meal_plan; DROP TRIGGER profile_changed; DROP TRIGGER goal_changed;
       ALTER TABLE nutrition_targets DROP COLUMN equation;
       ALTER TABLE nutrition_targets DROP COLUMN manual;
       ALTER TABLE nutrition_targets DROP COLUMN protein_pct;
       ALTER TABLE nutrition_targets DROP COLUMN fat_pct;
       ALTER TABLE nutrition_targets DROP COLUMN stale;
       ALTER TABLE user_profile DROP COLUMN current_kg; PRAGMA user_version=1;`,
    );
    migrate(io);
    assert.equal(repo.profile(), null);
    assert.equal(repo.language(), "ru");
    assert.deepEqual(repo.demo("today"), ["toast"]);
    const { profile } = validate({ ...draft(null), age: "22" });
    repo.saveProfile(profile, "en");
    const edit = { ...profile, nickname: "O'Neil", meals: 6 };
    repo.saveProfile(edit);
    assert.throws(
      () =>
        repo.saveProfile(
          { ...edit, age: 30, mode: "invalid", units: "imperial", target: 77 },
          "ru",
        ),
      /CHECK/,
    );
    assert.deepEqual(repo.profile(), edit);
    assert.equal(repo.language(), "en");
  } finally {
    db.close();
  }
});
test("A failed migration rolls back and newer versions are rejected", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE meal(id INTEGER)");
    assert.throws(() => migrate(adapter(db)), /already exists/);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, 0);
    assert.throws(
      () => db.prepare("SELECT * FROM app_settings"),
      /no such table/,
    );
    db.exec("PRAGMA user_version=9");
    assert.throws(() => migrate(adapter(db)), /Unsupported/);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, 9);
  } finally {
    db.close();
  }
});
