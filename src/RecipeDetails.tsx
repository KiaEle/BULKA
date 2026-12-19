import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { s } from "./dashboard";
import { Label, Button } from "./ui";
import ru from "./i18n/recipes.ru.json";
import en from "./i18n/recipes.en.json";
export const recipeIdeas = [
  { key: "toast", icon: "🥪", minutes: 10 },
  { key: "pasta", icon: "🍝", minutes: 25 },
  { key: "shake", icon: "🥤", minutes: 5 },
  { key: "burger", icon: "🍔", minutes: 20 },
] as const;
export function RecipeDetails({
  id,
  close,
}: {
  id: keyof typeof ru;
  close: () => void;
}) {
  const { t, i18n } = useTranslation();
  const recipe = (i18n.language === "ru" ? ru : en)[id];
  return (
    <View style={s.card}>
      <Label variant="label" style={s.lime}>
        {t("ingredients")}
      </Label>
      <Label>{recipe.ingredients}</Label>
      <Label variant="label" style={s.lime}>
        {t("method")}
      </Label>
      {recipe.steps.map((step, n) => (
        <Label key={n}>
          {n + 1}. {step}
        </Label>
      ))}
      <Label variant="caption">
        {t("allergens")} · {recipe.allergens}
      </Label>
      <Button title={t("close")} onPress={close} />
    </View>
  );
}
