import { Page, Tile, s } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label, Button } from "../../ui";
import { View } from "react-native";
import { useState } from "react";
import { meals } from "../../demo";
import ru from "../../i18n/recipes.ru.json";
import en from "../../i18n/recipes.en.json";
export default function Recipes() {
  const { t, i18n } = useTranslation();
  const recipes = i18n.language === "ru" ? ru : en;
  const [open, set] = useState<number | null>(null);
  return (
    <Page title={t("recipes")}>
      <Label variant="caption">{t("ideas")}</Label>
      {meals.map((m, i) => (
        <View key={m.key}>
          <Tile
            icon={m.icon}
            title={t(m.key)}
            detail={t("minutes", { n: [10, 25, 5, 20][i] })}
            action={() => set(open === i ? null : i)}
          />
          {open === i && (
            <View style={s.card}>
              <Label variant="label" style={s.lime}>
                {t("ingredients")}
              </Label>
              <Label>{recipes[m.key].ingredients}</Label>
              <Label variant="label" style={s.lime}>
                {t("method")}
              </Label>
              {recipes[m.key].steps.map((step, n) => (
                <Label key={n}>
                  {n + 1}. {step}
                </Label>
              ))}
              <Label variant="caption">
                {t("allergens")} · {recipes[m.key].allergens}
              </Label>
              <Button title={t("close")} onPress={() => set(null)} />
            </View>
          )}
        </View>
      ))}
    </Page>
  );
}
