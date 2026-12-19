import type { SQLiteDatabase } from "expo-sqlite";
type Db = Pick<
  SQLiteDatabase,
  "execSync" | "getFirstSync" | "getAllSync" | "runSync"
>;
export const kinds = ["breakfast", "lunch", "dinner", "snack"] as const;
export type Macros = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
};
export type Product = Macros & { name: string; source?: string };
export function servingMass(p: Product) {
  return p.source?.startsWith("recipe:") ? Number(p.source.split(":")[2]) : 0;
}
export type Food = Product & { id: number; favorite: number };
export type Entry = Food & { entryId: number; meal: string; grams: number };
export function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export function decimal(text: string) {
  const value = text.trim().replace(",", ".");
  return /^\d+(\.\d{1,3})?$/.test(value) ? Number(value) : NaN;
}
export function validProduct(p: Product) {
  return (
    p.name.trim().length > 0 &&
    p.name.length <= 100 &&
    p.kcal >= 0 &&
    p.kcal <= 1000 &&
    [p.protein, p.fat, p.carbs].every((x) => x >= 0 && x <= 100) &&
    p.protein + p.fat + p.carbs <= 101
  );
}
export function validPortion(g: number) {
  return g > 0 && g <= 10000;
}
export function portion(p: Macros, g: number): Macros {
  return {
    kcal: (p.kcal * g) / 100,
    protein: (p.protein * g) / 100,
    fat: (p.fat * g) / 100,
    carbs: (p.carbs * g) / 100,
  };
}
export function sum(entries: (Macros & { grams: number })[]) {
  const total: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const e of entries) {
    const part = portion(e, e.grams);
    for (const key of Object.keys(total) as (keyof Macros)[])
      total[key] += part[key];
  }
  return total;
}
export function dailySummary(
  entries: Entry[],
  saved: (Macros & { stale: boolean }) | null,
) {
  const total = sum(entries);
  const displayedKcal = Math.round(total.kcal * 100) / 100;
  const target = saved && !saved.stale && saved.kcal > 0 ? saved : null;
  const meals = new Map<string, Entry[]>();
  for (const entry of entries) {
    const group = meals.get(entry.meal);
    if (group) group.push(entry);
    else meals.set(entry.meal, [entry]);
  }
  return {
    total,
    target,
    balance: target
      ? Math.round((target.kcal - displayedKcal) * 100) / 100
      : null,
    percent: target ? Math.floor((displayedKcal * 100) / target.kcal) : null,
    groups: Array.from(meals, ([name, items]) => ({
      name,
      items,
      total: sum(items),
    })),
  };
}
export function barWidth(value: number, goal: number): `${number}%` {
  return `${goal > 0 ? Math.max(0, Math.min(100, (value / goal) * 100)) : 0}%`;
}
export function diary(db: Db) {
  function transaction(fn: () => void) {
    db.execSync("BEGIN IMMEDIATE");
    try {
      fn();
      db.execSync("COMMIT");
    } catch (error) {
      db.execSync("ROLLBACK");
      throw error;
    }
  }
  function parent(id: number) {
    return db.getFirstSync<{ meal_id: number }>(
      "SELECT meal_id FROM meal_entry WHERE id=?",
      id,
    )?.meal_id;
  }
  function cleanup(id: number | undefined) {
    if (id !== undefined)
      db.runSync(
        "DELETE FROM meal WHERE id=? AND time IS NULL AND NOT EXISTS (SELECT 1 FROM meal_entry WHERE meal_id=meal.id)",
        id,
      );
  }
  return {
    favorites() {
      return db
        .getAllSync<{ recipe_id: number }>(
          "SELECT recipe_id FROM favorite_recipe",
        )
        .map((row) => row.recipe_id);
    },
    favoriteDish(
      dish: { id: number; key: string; minutes: number },
      enabled: boolean,
    ) {
      transaction(() => {
        if (enabled) {
          db.runSync(
            "INSERT OR IGNORE INTO recipe(id,title,steps,servings,minutes) VALUES(?,?,?,1,?)",
            dish.id,
            dish.key,
            "catalog:" + dish.key,
            dish.minutes,
          );
          db.runSync(
            "INSERT OR IGNORE INTO favorite_recipe(recipe_id) VALUES(?)",
            dish.id,
          );
        } else
          db.runSync("DELETE FROM favorite_recipe WHERE recipe_id=?", dish.id);
      });
    },
    entries(day: string) {
      return db.getAllSync<Entry>(
        `SELECT f.*,e.id entryId,e.grams,m.name meal FROM meal m JOIN meal_entry e ON e.meal_id=m.id JOIN food_item f ON f.id=e.food_id WHERE m.day=? ORDER BY m.id,e.id`,
        day,
      );
    },
    days() {
      return db.getAllSync<{ day: string }>(
        "SELECT DISTINCT day FROM meal JOIN meal_entry ON meal.id=meal_entry.meal_id ORDER BY day DESC",
      );
    },
    products() {
      return db.getAllSync<Food & { recent: number | null }>(
        `SELECT f.*,MAX(e.id) recent FROM food_item f LEFT JOIN meal_entry e ON e.food_id=f.id WHERE f.source NOT LIKE 'recipe:%' GROUP BY f.id ORDER BY recent DESC, f.id DESC`,
      );
    },
    favorite(id: number, enabled: boolean) {
      db.runSync(
        "UPDATE food_item SET favorite=? WHERE id=?",
        Number(enabled),
        id,
      );
    },
    save(
      day: string,
      meal: string,
      product: Product | number,
      grams: number,
      entryId?: number,
    ) {
      if (
        !validPortion(grams) ||
        !meal.trim() ||
        shift(day, 0) !== day ||
        !/^\d{4}-\d{2}-\d{2}$/.test(day)
      )
        throw Error("Invalid entry");
      transaction(() => {
        let foodId: number;
        if (typeof product === "number") foodId = product;
        else {
          if (!validProduct(product)) throw Error("Invalid product");
          const source = product.source ?? "manual";
          const existing = servingMass(product)
            ? db.getFirstSync<{ id: number }>(
                "SELECT id FROM food_item WHERE source=? AND name=? AND kcal=? AND protein=? AND fat=? AND carbs=?",
                source,
                product.name,
                product.kcal,
                product.protein,
                product.fat,
                product.carbs,
              )
            : null;
          foodId =
            existing?.id ??
            db.runSync(
              "INSERT INTO food_item(name,kcal,protein,fat,carbs,source) VALUES(?,?,?,?,?,?)",
              product.name.trim(),
              product.kcal,
              product.protein,
              product.fat,
              product.carbs,
              source,
            ).lastInsertRowId;
        }
        const mealId =
          db.getFirstSync<{ id: number }>(
            "SELECT id FROM meal WHERE day=? AND name=? AND time IS NULL",
            day,
            meal,
          )?.id ??
          db.runSync("INSERT INTO meal(day,name) VALUES(?,?)", day, meal)
            .lastInsertRowId;
        if (entryId === undefined)
          db.runSync(
            "INSERT INTO meal_entry(meal_id,food_id,grams) VALUES(?,?,?)",
            mealId,
            foodId,
            grams,
          );
        else {
          const old = parent(entryId);
          if (
            !db.runSync(
              "UPDATE meal_entry SET meal_id=?, food_id=?,grams=? WHERE id=?",
              mealId,
              foodId,
              grams,
              entryId,
            ).changes
          )
            throw Error("Missing entry");
          cleanup(old);
        }
      });
    },
    remove(id: number) {
      transaction(() => {
        const old = parent(id);
        db.runSync("DELETE FROM meal_entry WHERE id=?", id);
        cleanup(old);
      });
    },
  };
}
