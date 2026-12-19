import { Page, Tile } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label } from "../../ui";
import { View } from "react-native";
import { useState } from "react";
import { recipeIdeas, RecipeDetails } from "../../RecipeDetails";
export default function Recipes() {
  const { t } = useTranslation();
  const [open, set] = useState<number | null>(null);
  return (
    <Page title={t("recipes")}>
      <Label variant="caption">{t("ideas")}</Label>
      {recipeIdeas.map((m, i) => (
        <View key={m.key}>
          <Tile
            icon={m.icon}
            title={t(m.key)}
            detail={t("minutes", { n: m.minutes })}
            action={() => set(open === i ? null : i)}
          />
          {open === i && <RecipeDetails id={m.key} close={() => set(null)} />}
        </View>
      ))}
    </Page>
  );
}
