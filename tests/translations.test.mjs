import test from "node:test";
import assert from "node:assert/strict";
import { createInstance } from "i18next";
import ru from "../src/i18n/ru.json" with { type: "json" };
import en from "../src/i18n/en.json" with { type: "json" };

test("Translation keys match and values are present", () => {
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
  for (const value of [...Object.values(ru), ...Object.values(en)])
    assert.ok(value.trim());
});
test("Switching language updates the labels offline", async () => {
  const instance = createInstance();
  await instance.init({
    lng: "ru",
    resources: { ru: { translation: ru }, en: { translation: en } },
  });
  assert.equal(instance.t("language"), "Язык приложения");
  await instance.changeLanguage("en");
  assert.equal(instance.t("language"), "App language");
  await instance.changeLanguage("ru");
  assert.equal(instance.t("back"), "Назад");
});
