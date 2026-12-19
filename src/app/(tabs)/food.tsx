import { Page, Tile } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label } from "../../ui";

import { meals, useDemo, goal } from "../../demo";
export default function Food() {
  const { t } = useTranslation();
  const { eaten, toggle, totals } = useDemo();
  return (
    <Page title={t("food")}>
      <Label>
        {totals.kcal} / {goal} {t("kcal")}
      </Label>
      <Label variant="caption">{t("hint")}</Label>
      {meals.map((m, i) => (
        <Tile
          key={m.key}
          title={t(m.key)}
          icon={m.icon}
          detail={m.time + " · " + m.kcal + " " + t("kcal")}
          checked={eaten.includes(i)}
          action={() => toggle(i)}
        />
      ))}
    </Page>
  );
}
