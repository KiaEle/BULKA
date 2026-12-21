import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import ru from "../src/i18n/recipes.ru.json" with { type: "json" };
import en from "../src/i18n/recipes.en.json" with { type: "json" };
import data from "../src/nutrients.json" with { type: "json" };
import namesRu from "../src/i18n/foods.ru.json" with { type: "json" };
import namesEn from "../src/i18n/foods.en.json" with { type: "json" };
import {
  recipeIdeas,
  dailyDish,
  components,
  recipeFacts,
  matches,
  filters,
  snapshot,
} from "../src/catalog.ts";
import { portion, servingMass, validProduct } from "../src/db/diary.ts";
test("Catalog includes ingredients, allergens and matching steps", () => {
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
  assert.deepEqual(
    Object.keys(ru).sort(),
    recipeIdeas.map((d) => d.key).sort(),
  );
  assert.equal(new Set(recipeIdeas.map((d) => d.id)).size, recipeIdeas.length);
  for (const key of Object.keys(ru)) {
    assert.equal(ru[key].steps.length, en[key].steps.length);
    for (const item of [ru[key], en[key]]) {
      assert.ok(item.description.trim() && item.allergens.trim());
      assert.ok(
        item.steps.length >= 3 && item.steps.every((step) => step.trim()),
      );
    }
  }
});
test("All ingredients have FDC IDs, bilingual names and nutrition values", () => {
  for (const d of recipeIdeas) {
    for (const { key, grams } of components(d)) {
      assert.ok(grams > 0 && namesRu[key] && namesEn[key] && data[key].fdc > 0);
      for (const k of ["protein", "fat", "carbs", "kcal"])
        assert.ok(data[key][k] >= 0);
    }
  }
  for (const filter of filters)
    assert.ok(
      recipeIdeas.some((d) => matches(d, filter, data)),
      filter,
    );
});
test("Toast totals use weighted ingredients and a half serving halves each quantity", () => {
  const toast = recipeIdeas.find((d) => d.key === "toast");
  assert.equal(recipeFacts(toast, data).totals.kcal, 443.6);
  assert.deepEqual(
    components(toast, 0.5).map((x) => x.grams),
    [30, 25, 30, 5],
  );
});
test("Diary snapshot matches every recipe for half and multiple servings", () => {
  for (const d of recipeIdeas) {
    const product = snapshot(d, data, d.key);
    assert.ok(validProduct(product));
    for (const n of [0.5, 1, 1.5, 10]) {
      const logged = portion(product, servingMass(product) * n);
      const calculated = recipeFacts(d, data, n).totals;
      for (const key of Object.keys(logged))
        assert.ok(Math.abs(logged[key] - calculated[key]) < 1e-8);
    }
  }
});

test("Artwork cells match stable dish IDs and both image sheets are square PNGs", () => {
  const order = [
    "toast",
    "pasta",
    "shake",
    "burger",
    "porridge",
    "berryCup",
    "chickenBowl",
    "quesadilla",
    "tunaPotato",
    "eggToast",
    "chocoShake",
    "tunaMelt",
    "chickenMac",
    "bananaWrap",
    "chickenBun",
    "strawberryShake",
  ];
  assert.equal(recipeIdeas.length, order.length);
  for (const d of recipeIdeas) assert.equal(order[-d.id - 1], d.key);
  for (const file of ["dishes", "expressions"]) {
    const bytes = readFileSync(
      new URL("../assets/" + file + ".png", import.meta.url),
    );
    assert.equal(bytes.toString("ascii", 1, 4), "PNG");
    assert.equal(bytes.readUInt32BE(16), bytes.readUInt32BE(20));
    assert.ok(bytes.readUInt32BE(16) >= 1024);
  }
});
test("Daily suggestions rotate within each meal category across month and year boundaries", () => {
  for (const meal of ["breakfast", "lunch", "snack", "dinner"]) {
    const a = dailyDish("2026-12-31", meal),
      b = dailyDish("2027-01-01", meal);
    assert.ok(a.tags.includes(meal) && b.tags.includes(meal));
    assert.notEqual(a.id, b.id);
    assert.equal(a, dailyDish("2026-12-31", meal));
  }
});
