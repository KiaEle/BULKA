import { useState } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";
import { Catalog, type Selection } from "../../RecipeDetails";
import { EntryEditor } from "../../EntryEditor";
import { dayKey } from "../../db/diary";
export default function Recipes() {
  const { t } = useTranslation();
  const [selection, set] = useState<(Selection & { day: string }) | null>(null);
  if (selection)
    return (
      <EntryEditor
        day={selection.day}
        meal={selection.dish.tags[0]}
        selection={selection}
        close={(day) => {
          set(null);
          if (day) Alert.alert(t("dishSaved"));
        }}
      />
    );
  return (
    <Catalog pick={(value) => set({ ...value, day: dayKey(new Date()) })} />
  );
}
