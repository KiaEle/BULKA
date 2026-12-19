import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate, storage } from "../src/db/storage.ts";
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
    repo.saveDemo("today", ["toast", "shake"]);
    db.close();
    db = new DatabaseSync(path);
    migrate(adapter(db));
    const restored = storage(adapter(db));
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
