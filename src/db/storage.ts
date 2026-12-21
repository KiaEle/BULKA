import type { SQLiteDatabase } from "expo-sqlite";
import type { Profile } from "../profile/model";
import type { Plan } from "../nutrition";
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
  `ALTER TABLE user_profile ADD COLUMN current_kg REAL CHECK(current_kg>0);`,
  `ALTER TABLE nutrition_targets ADD COLUMN equation TEXT CHECK(equation IN ('male','female'));
   ALTER TABLE nutrition_targets ADD COLUMN manual INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE nutrition_targets ADD COLUMN protein_pct INTEGER NOT NULL DEFAULT 20;
   ALTER TABLE nutrition_targets ADD COLUMN fat_pct INTEGER NOT NULL DEFAULT 30;
   ALTER TABLE nutrition_targets ADD COLUMN stale INTEGER NOT NULL DEFAULT 1;
   CREATE TRIGGER profile_changed AFTER UPDATE ON user_profile
   WHEN NEW.age IS NOT OLD.age OR NEW.height_cm IS NOT OLD.height_cm OR
   NEW.current_kg IS NOT OLD.current_kg OR NEW.activity IS NOT OLD.activity
   BEGIN UPDATE nutrition_targets SET stale=1; END;
   CREATE TRIGGER goal_changed AFTER UPDATE ON user_goals WHEN NEW.goal IS NOT OLD.goal
   BEGIN UPDATE nutrition_targets SET stale=1; END;`,
  `CREATE TABLE meal_plan(
    id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, time TEXT NOT NULL,
    meal TEXT NOT NULL, dish TEXT NOT NULL, servings REAL NOT NULL CHECK(servings BETWEEN 0.5 AND 10),
    skipped INTEGER NOT NULL DEFAULT 0 CHECK(skipped IN(0,1)),
    entry_id INTEGER UNIQUE REFERENCES meal_entry(id) ON DELETE SET NULL,
    CHECK(entry_id IS NULL OR skipped=0)
  );
  CREATE INDEX meal_plan_schedule ON meal_plan(day,time);`,
  `CREATE INDEX IF NOT EXISTS meal_day_name ON meal(day,name,time);
CREATE INDEX IF NOT EXISTS entry_meal ON meal_entry(meal_id);
CREATE INDEX IF NOT EXISTS entry_food ON meal_entry(food_id);`,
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
    nutrition() {
      const row = db.getFirstSync<
        Omit<Plan, "manual"> & { manual: number; stale: number }
      >(`
      SELECT kcal,protein,fat,carbs,equation,manual,protein_pct proteinPct,fat_pct fatPct,stale
      FROM nutrition_targets WHERE id=1`);
      return row ? { ...row, manual: !!row.manual, stale: !!row.stale } : null;
    },
    saveNutrition(p: Plan) {
      db.runSync(
        `INSERT INTO nutrition_targets(id,kcal,protein,fat,carbs,equation,manual,protein_pct,fat_pct,stale)
      VALUES(1,?,?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET kcal=excluded.kcal,protein=excluded.protein,
      fat=excluded.fat,carbs=excluded.carbs,equation=excluded.equation,manual=excluded.manual,
      protein_pct=excluded.protein_pct,fat_pct=excluded.fat_pct,stale=0`,
        p.kcal,
        p.protein,
        p.fat,
        p.carbs,
        p.equation,
        Number(p.manual),
        p.proteinPct,
        p.fatPct,
      );
    },
    profile(): Profile | null {
      const row = db.getFirstSync<Omit<Profile, "rough"> & { rough: number }>(`
      SELECT COALESCE(p.nickname,'') nickname,p.age,p.height_cm height,
      COALESCE((SELECT kg FROM weight_entry ORDER BY measured_at DESC,id DESC LIMIT 1),p.current_kg) weight,
      p.activity,p.meals_per_day meals,g.target_kg target,g.goal,a.units,m.mode,m.rough
      FROM user_profile p JOIN user_goals g ON g.id=p.id JOIN app_settings a ON a.id=p.id
      JOIN motivation_settings m ON m.id=p.id WHERE p.id=1`);
      return row ? { ...row, rough: row.rough === 1 } : null;
    },
    saveProfile(p: Profile, language?: Language) {
      db.execSync("BEGIN IMMEDIATE");
      try {
        db.runSync(
          `INSERT INTO user_profile(id,nickname,age,height_cm,current_kg,activity,meals_per_day)
        VALUES(1,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,age=excluded.age,
        height_cm=excluded.height_cm,current_kg=CASE WHEN EXISTS(SELECT 1 FROM weight_entry) THEN user_profile.current_kg ELSE excluded.current_kg END,activity=excluded.activity,meals_per_day=excluded.meals_per_day`,
          p.nickname,
          p.age,
          p.height,
          p.weight,
          p.activity,
          p.meals,
        );
        db.runSync(
          "INSERT INTO user_goals(id,goal,target_kg) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET goal=excluded.goal,target_kg=excluded.target_kg",
          p.goal,
          p.target,
        );
        db.runSync(
          "INSERT INTO app_settings(id,units) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET units=excluded.units",
          p.units,
        );
        if (language)
          db.runSync("UPDATE app_settings SET language=? WHERE id=1", language);
        db.runSync(
          "INSERT INTO motivation_settings(id,mode,rough) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET mode=excluded.mode,rough=excluded.rough",
          p.mode,
          Number(p.rough),
        );
        db.execSync("COMMIT");
      } catch (error) {
        db.execSync("ROLLBACK");
        throw error;
      }
    },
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
