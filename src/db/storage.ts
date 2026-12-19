import type { SQLiteDatabase } from "expo-sqlite";
type Db = Pick<SQLiteDatabase, "execSync" | "getFirstSync" | "runSync">;
type Language = "ru" | "en";
const migrations = [
  `
CREATE TABLE app_settings(id INTEGER PRIMARY KEY CHECK(id=1), language TEXT CHECK(language IN ('ru','en')), units TEXT NOT NULL DEFAULT 'metric');
CREATE TABLE demo_state(id INTEGER PRIMARY KEY CHECK(id=1), day TEXT NOT NULL, selected TEXT NOT NULL);
CREATE TABLE user_profile(id INTEGER PRIMARY KEY CHECK(id=1), nickname TEXT, age INTEGER CHECK(age>=18), height_cm REAL CHECK(height_cm>0), activity TEXT, meals_per_day INTEGER CHECK(meals_per_day>0));
CREATE TABLE user_goals(id INTEGER PRIMARY KEY CHECK(id=1), target_kg REAL CHECK(target_kg>0), goal TEXT);
CREATE TABLE nutrition_targets(id INTEGER PRIMARY KEY CHECK(id=1), kcal REAL CHECK(kcal>0), protein REAL CHECK(protein>=0), fat REAL CHECK(fat>=0), carbs REAL CHECK(carbs>=0));
CREATE TABLE weight_entry(id INTEGER PRIMARY KEY, measured_at TEXT NOT NULL, kg REAL NOT NULL CHECK(kg>0));
CREATE INDEX weight_time ON weight_entry(measured_at);
CREATE TABLE food_item(id INTEGER PRIMARY KEY, name TEXT NOT NULL, kcal REAL NOT NULL CHECK(kcal>=0), protein REAL NOT NULL CHECK(protein>=0), fat REAL NOT NULL CHECK(fat>=0), carbs REAL NOT NULL CHECK(carbs>=0), source TEXT NOT NULL, favorite INTEGER DEFAULT 0 CHECK(favorite IN (0,1)));
CREATE TABLE meal(id INTEGER PRIMARY KEY, day TEXT NOT NULL, name TEXT NOT NULL, time TEXT);
CREATE INDEX meal_day ON meal(day);
CREATE TABLE meal_entry(id INTEGER PRIMARY KEY, meal_id INTEGER NOT NULL REFERENCES meal ON DELETE CASCADE, food_id INTEGER NOT NULL REFERENCES food_item, grams REAL NOT NULL CHECK(grams>0));
CREATE TABLE recipe(id INTEGER PRIMARY KEY, title TEXT NOT NULL, steps TEXT NOT NULL, servings INTEGER NOT NULL CHECK(servings>0), minutes INTEGER CHECK(minutes>0));
CREATE TABLE recipe_ingredient(id INTEGER PRIMARY KEY, recipe_id INTEGER NOT NULL REFERENCES recipe ON DELETE CASCADE, food_id INTEGER NOT NULL REFERENCES food_item, grams REAL NOT NULL CHECK(grams>0));
CREATE TABLE favorite_recipe(recipe_id INTEGER PRIMARY KEY REFERENCES recipe ON DELETE CASCADE);
CREATE TABLE reminder(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, time TEXT NOT NULL, days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 127), enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)));
CREATE TABLE motivation_settings(id INTEGER PRIMARY KEY CHECK(id=1), mode TEXT NOT NULL DEFAULT 'silent' CHECK(mode IN ('silent','calm','coach','rage')), rough INTEGER NOT NULL DEFAULT 0 CHECK(rough IN (0,1)));
`,
];
export function migrate(db: Db) {
  db.execSync("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;");
  db.execSync("BEGIN IMMEDIATE");
  try {
    const version = db.getFirstSync<{ user_version: number }>(
      "PRAGMA user_version",
    )?.user_version;
    if (version === undefined || version < 0 || version > migrations.length)
      throw Error("Unsupported BULKA schema");
    for (let i = version; i < migrations.length; i++) {
      db.execSync(migrations[i]);
      db.execSync(`PRAGMA user_version=${i + 1}`);
    }
    db.execSync("COMMIT");
  } catch (error) {
    db.execSync("ROLLBACK");
    throw error;
  }
}
export function storage(db: Db) {
  return {
    language: () =>
      db.getFirstSync<{ language: Language | null }>(
        "SELECT language FROM app_settings WHERE id=1",
      )?.language,
    saveLanguage(language: Language) {
      db.runSync(
        "INSERT INTO app_settings(id,language) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET language=excluded.language",
        language,
      );
    },
    demo(day: string): string[] | undefined {
      const row = db.getFirstSync<{ selected: string }>(
        "SELECT selected FROM demo_state WHERE id=1 AND day=?",
        day,
      );
      if (!row) return;
      const keys: unknown = JSON.parse(row.selected);
      if (Array.isArray(keys) && keys.every((k) => typeof k === "string"))
        return keys;
      throw Error("Invalid demo state");
    },
    saveDemo(day: string, keys: string[]) {
      db.runSync(
        "INSERT INTO demo_state(id,day,selected) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,selected=excluded.selected",
        day,
        JSON.stringify(keys),
      );
    },
  };
}
