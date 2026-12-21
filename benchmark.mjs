import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { migrate } from "./src/db/storage.ts";
import { diary, dailySummary } from "./src/db/diary.ts";

const db = new DatabaseSync(":memory:");
const io = {
  execSync: (sql) => db.exec(sql),
  getFirstSync: (sql, ...v) => db.prepare(sql).get(...v),
  getAllSync: (sql, ...v) => db.prepare(sql).all(...v),
  runSync: (sql, ...v) => db.prepare(sql).run(...v),
};
try {
  migrate(io);
  db.exec(`DROP INDEX entry_meal; DROP INDEX entry_food; DROP INDEX meal_day_name; PRAGMA user_version=4;
 INSERT INTO food_item VALUES(1,'sample',200,10,8,22,'manual',0);
 WITH RECURSIVE seq(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM seq WHERE i<21899)
 INSERT INTO meal(day,name) SELECT date('2026-12-21','-'||(i/6)||' days'), 'meal-'||(i%6) FROM seq;
 INSERT INTO meal_entry(meal_id,food_id,grams) SELECT id,1,125 FROM meal;
 `);
  const repo = diary(io);
  const load = () => dailySummary(repo.entries("2026-12-21"), null);
  for (const version of [4, 5]) {
    if (version === 5) migrate(io);
    assert.equal(load().total.kcal, 1500);
    assert.equal(repo.days().length, 3650);
    for (let i = 0; i < 20; i++) load();
    const times = Array.from({ length: 200 }, () => {
      const start = performance.now();
      load();
      return performance.now() - start;
    }).sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        version,
        entries: 21900,
        iterations: 200,
        medianMs: times[99],
        p95Ms: times[189],
      }),
    );
  }
} finally {
  db.close();
}
