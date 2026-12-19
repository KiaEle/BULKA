import test from "node:test";
import assert from "node:assert/strict";
import ru from "../src/i18n/recipes.ru.json" with { type: "json" };
import en from "../src/i18n/recipes.en.json" with { type: "json" };
import data from "../src/nutrients.json" with { type: "json" };
import namesRu from "../src/i18n/foods.ru.json" with { type: "json" };
import namesEn from "../src/i18n/foods.en.json" with { type: "json" };
import {
  recipeIdeas,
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
