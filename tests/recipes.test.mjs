import test from "node:test";
import assert from "node:assert/strict";
import ru from "../src/i18n/recipes.ru.json" with { type: "json" };
import en from "../src/i18n/recipes.en.json" with { type: "json" };
test("Four recipes include ingredients, allergens and matching steps", () => {
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
  assert.equal(Object.keys(ru).length, 4);
  for (const key of Object.keys(ru)) {
    assert.equal(ru[key].steps.length, en[key].steps.length);
    for (const item of [ru[key], en[key]]) {
      assert.ok(item.ingredients.trim() && item.allergens.trim());
      assert.ok(
        item.steps.length >= 3 && item.steps.every((step) => step.trim()),
      );
    }
  }
});
