import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ru from "./ru.json";
import en from "./en.json";

export const languages = { ru: "Русский", en: "English" } as const;
const resources = {
  ru: { translation: ru },
  en: { translation: en },
} satisfies Record<keyof typeof languages, { translation: typeof ru }>;
declare module "i18next" {
  interface CustomTypeOptions {
    resources: typeof resources.ru;
  }
}
const preferred = getLocales().find(
  ({ languageCode }) => languageCode === "ru" || languageCode === "en",
);
void i18n.use(initReactI18next).init({
  resources,
  lng: preferred?.languageCode ?? "en",
  fallbackLng: "en",
  initAsync: false,
  interpolation: { escapeValue: false },
});
export default i18n;
