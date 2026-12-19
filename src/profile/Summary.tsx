import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Label } from "../ui";
import { s } from "../dashboard";
import { factors, type Profile } from "./model";
export function Summary({ data: p }: { data: Profile }) {
  const { t, i18n } = useTranslation();
  const f = factors(p.units);
  const metric = p.units === "metric";
  const weight = (n: number) =>
    (n / f.weight).toLocaleString(i18n.language) +
    " " +
    t(metric ? "kg" : "lb");
  return (
    <View style={s.card}>
      <Label variant="heading" style={s.lime}>
        {p.nickname || t("personal")}
      </Label>
      <Label>{t(p.goal)}</Label>
      <Label variant="caption">
        {t("ageShort")} · {p.age}
      </Label>
      {p.height !== null && (
        <Label>
          {t("height")} · {(p.height / f.height).toLocaleString(i18n.language)}{" "}
          {t(metric ? "cm" : "inch")}
        </Label>
      )}
      {p.weight !== null && (
        <Label>
          {t("weight")} · {weight(p.weight)}
        </Label>
      )}
      {p.target !== null && (
        <Label>
          {t("desired")} · {weight(p.target)}
        </Label>
      )}
      <Label>{t(p.units)}</Label>
      {p.activity && <Label>{t(p.activity)}</Label>}
      <Label>{p.meals ? t("count") + " · " + p.meals : t("free")}</Label>
      <Label>
        {t("tone")} · {t(p.mode)}
      </Label>
      {p.rough && <Label variant="caption">{t("rough")} ✓</Label>}
    </View>
  );
}
