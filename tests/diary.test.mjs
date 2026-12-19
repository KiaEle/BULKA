import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "../src/db/storage.ts";
import { recipeIdeas, snapshot } from "../src/catalog.ts";
import data from "../src/nutrients.json" with { type: "json" };
import {
  diary,
  servingMass,
  dailySummary,
  barWidth,
  decimal,
  shift,
  portion,
  sum,
  validProduct,
  validPortion,
} from "../src/db/diary.ts";
const food = { name: "Test 'A'", kcal: 200, protein: 10, fat: 8, carbs: 22 };
const day = "2026-12-19";
test("Dish favorites persist and serving edits do not change other entries", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "bulka-recipe-"));
  const file = join(dir, "test.db");
  const { db, repo } = open(t, file);
  const dish = recipeIdeas[0],
    product = snapshot(dish, data, "Toast"),
    mass = servingMass(product);
  repo.favoriteDish(dish, true);
  repo.favoriteDish(dish, true);
  repo.save(day, "snack", product, mass);
  repo.save(day, "breakfast", product, mass);
  db.close();
  const reopened = open(t, file).repo;
  t.after(() => rmSync(dir, { recursive: true }));
  assert.deepEqual(reopened.favorites(), [dish.id]);
  const [entry] = reopened.entries(day);
  reopened.save(day, "dinner", entry, servingMass(entry) / 2, entry.entryId);
  assert.ok(Math.abs(sum(reopened.entries(day)).kcal - 665.4) < 1e-8);
  assert.equal(reopened.products().length, 0);
  reopened.favoriteDish(dish, false);
  assert.deepEqual(reopened.favorites(), []);
  assert.equal(reopened.entries(day).length, 2);
});
const target = { kcal: 2000, protein: 100, fat: 70, carbs: 240, stale: false };
test("Home has zero totals and hides absent or stale targets", () => {
  for (const plan of [
    null,
    { ...target, stale: true },
    { ...target, kcal: 0 },
  ]) {
    const empty = dailySummary([], plan);
    assert.equal(empty.total.kcal, 0);
    assert.equal(empty.balance, null);
    assert.equal(empty.target, null);
    assert.equal(empty.percent, null);
  }
  assert.equal(dailySummary([], target).balance, 2000);
  assert.equal(barWidth(500, 0), "0%");
});
test("Home follows today's diary after edits, moves, and deletion", (t) => {
  const { repo } = open(t);
  const read = () => dailySummary(repo.entries(day), target);
  repo.save(day, "breakfast", food, 125);
  const [a] = repo.entries(day);
  repo.save(day, "breakfast", a.id, 75);
  repo.save(day, "custom:Second lunch", a.id, 100);
  repo.save(shift(day, -1), "snack", a.id, 200);
  assert.deepEqual(read().total, {
    kcal: 600,
    protein: 30,
    fat: 24,
    carbs: 66,
  });
  assert.equal(read().groups.length, 2);
  assert.equal(read().groups[0].total.kcal, 400);
  assert.equal(read().percent, 30);
  assert.equal(read().balance, 1400);
  repo.save(day, "breakfast", a.id, 825, a.entryId);
  assert.equal(read().balance, 0);
  assert.equal(read().percent, 100);
  repo.save(day, "breakfast", a.id, 925, a.entryId);
  assert.equal(read().percent, 110);
  assert.equal(read().balance, -200);
  assert.equal(barWidth(read().total.kcal, target.kcal), "100%");
  repo.save(shift(day, -1), "breakfast", a.id, 925, a.entryId);
  assert.equal(read().total.kcal, 350);
  repo.remove(repo.entries(day)[0].entryId);
  assert.equal(read().total.kcal, 200);
});
function open(t, path = ":memory:") {
  const db = new DatabaseSync(path);
  t.after(() => {
    if (db.isOpen) db.close();
  });
  const adapter = {
    execSync: (s) => db.exec(s),
    getFirstSync: (s, ...p) => db.prepare(s).get(...p),
    getAllSync: (s, ...p) => db.prepare(s).all(...p),
    runSync: (s, ...p) => {
      const r = db.prepare(s).run(...p);
      return { ...r, lastInsertRowId: r.lastInsertRowid };
    },
  };
  migrate(adapter);
  return { db, repo: diary(adapter) };
}
test("Moving a serving and reopening a file preserves food and favorites", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "bulka-diary-"));
  const file = join(dir, "test.db");
  const { db, repo } = open(t, file);
  repo.save(day, "snack", food, 100);
  const [a] = repo.entries(day);
  repo.favorite(a.id, true);
  const yesterday = shift(day, -1);
  repo.save(yesterday, "lunch", a.id, 12.5, a.entryId);
  db.close();
  const reopened = open(t, file);
  t.after(() => rmSync(dir, { recursive: true }));
  assert.deepEqual(reopened.repo.entries(day), []);
  const [entry] = reopened.repo.entries(yesterday);
  assert.equal(entry.favorite, 1);
  assert.equal(entry.meal, "lunch");
  assert.equal(entry.grams, 12.5);
  assert.equal(entry.name, food.name);
});
test("Portions, comma input, and sums before rounding", () => {
  assert.equal(decimal(" 12,5 "), 12.5);
  assert.deepEqual(portion(food, 125), {
    kcal: 250,
    protein: 12.5,
    fat: 10,
    carbs: 27.5,
  });
  assert.equal(
    sum(Array(10).fill({ ...food, grams: 0.1 })).protein.toFixed(2),
    "0.10",
  );
  for (const v of ["", "-2", "1.2.3", "1e4", "0", "10001"])
    assert.equal(validPortion(decimal(v)), false);
  for (const patch of [
    { name: " " },
    { fat: NaN },
    { protein: -1 },
    { carbs: 99 },
    { kcal: Infinity },
  ])
    assert.equal(validProduct({ ...food, ...patch }), false);
});
test("Local calendar crosses months, leap days and years", () => {
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
  assert.equal(shift("2025-12-31", 1), "2026-01-01");
});
test("Library, favorites, grouping, editing, calendar and deletion", (t) => {
  const { db, repo } = open(t);
  repo.save(day, "breakfast", food, 125);
  const [a] = repo.entries(day);
  repo.favorite(a.id, true);
  repo.save(day, "breakfast", a.id, 75);
  repo.save(shift(day, -1), "custom:Второй ужин", a.id, 50);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM meal").get().n, 2);
  assert.equal(repo.products().length, 1);
  assert.equal(repo.products()[0].favorite, 1);
  assert.deepEqual(
    repo.days().map((r) => r.day),
    [day, shift(day, -1)],
  );
  assert.equal(sum(repo.entries(day)).kcal, 400);
  repo.save(day, "lunch", a.id, 100, a.entryId);
  assert.equal(sum(repo.entries(day)).kcal, 350);
  assert.equal(sum(repo.entries(shift(day, -1))).kcal, 100);
  repo.remove(a.entryId);
  assert.equal(sum(repo.entries(day)).kcal, 150);
  repo.remove(repo.entries(day)[0].entryId);
  assert.equal(repo.days().length, 1);
  assert.equal(repo.products()[0].favorite, 1);
  repo.favorite(a.id, false);
  assert.equal(repo.products()[0].favorite, 0);
});
test("Replacement retains other entries and failed writes leave no partial data", (t) => {
  const { repo, db } = open(t);
  repo.save(day, "snack", food, 100);
  const [a] = repo.entries(day);
  repo.save(day, "snack", a.id, 120);
  repo.save(day, "dinner", { ...food, name: "B", kcal: 220 }, 100, a.entryId);
  assert.equal(sum(repo.entries(day)).kcal, 460);
  assert.throws(() => repo.save(day, "breakfast", 999, 100));
  assert.throws(() => repo.save(day, "breakfast", food, 20, 999));
  assert.throws(() => repo.save("2026-02-30", "lunch", food, 100));
  assert.equal(repo.products().length, 2);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM meal").get().n, 2);
  assert.equal(repo.entries(day).length, 2);
});
