import { Page, Tile, s } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label, Button } from "../../ui";
import { View } from "react-native";
import { useState } from "react";
import { meals } from "../../demo";
export default function Recipes() {
  const { t } = useTranslation();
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
              <Label>
                {t(
                  (["toastTip", "pastaTip", "shakeTip", "burgerTip"] as const)[
                    i
                  ],
                )}
              </Label>
              <Button title={t("close")} onPress={() => set(null)} />
            </View>
          )}
        </View>
      ))}
    </Page>
  );
}
