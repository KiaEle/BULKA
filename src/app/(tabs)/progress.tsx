import { Page, s } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label } from "../../ui";
import { View, Pressable } from "react-native";
import { useState } from "react";
import { weights } from "../../demo";
import { colors } from "../../theme";
export default function Progress() {
  const { t, i18n } = useTranslation();
  const [day, set] = useState(weights.length - 1);
  const format = (n: number) =>
    n.toLocaleString(i18n.language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) +
    " " +
    t("kg");
  function date(i: number) {
    const d = new Date();
    d.setDate(d.getDate() - weights.length + 1 + i);
    return d.toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
    });
  }
  return (
    <Page title={t("progress")}>
      <View style={s.card}>
        <Label variant="caption">{date(day)}</Label>
        <Label variant="stat" style={s.lime}>
          {format(weights[day])}
        </Label>
        <View style={s.bars}>
          {weights.map((w, i) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: day === i }}
              accessibilityLabel={date(i) + " " + format(w)}
              key={i}
              onPress={() => set(i)}
              style={[
                s.bar,
                {
                  height: `${(w - 65) * 65}%`,
                  backgroundColor:
                    day === i ? colors.primary : colors.secondary,
                },
              ]}
            />
          ))}
        </View>
        <View style={s.row}>
          <Label variant="caption">{date(0)}</Label>
          <Label variant="caption">{date(6)}</Label>
        </View>
        <Label variant="caption">{t("scale")}</Label>
      </View>
      <Label>
        {t("week")} +{format(weights[6] - weights[0])}
      </Label>
      <Label>
        {t("target")} 72 {t("kg")}
      </Label>
    </Page>
  );
}
