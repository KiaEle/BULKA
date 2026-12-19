import { Page, Tile, s } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label, Button } from "../../ui";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { goal, meals, useDemo, weights } from "../../demo";
import { colors } from "../../theme";
import { useProfile } from "../../profile/context";
export default function Home() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const nickname = useProfile().profile?.nickname;
  const { totals, next } = useDemo();
  const date = new Date().toLocaleDateString(i18n.language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const pct = Math.round((totals.kcal / goal) * 100);
  return (
    <Page title={nickname ? t("hi", { nickname }) : t("greeting")}>
      <Label variant="caption">{date}</Label>
      <View style={s.hero}>
        <View style={[s.row, s.wrap]}>
          <Label variant="label" style={s.ink}>
            {t("today")}
          </Label>
          <Label variant="label" style={s.ink}>
            {pct}%
          </Label>
        </View>
        <Label variant="stat">
          {totals.kcal}{" "}
          <Label style={s.ink}>
            / {goal} {t("kcal")}
          </Label>
        </Label>
        <View style={[s.track, { backgroundColor: colors.limeTrack }]}>
          <View
            style={[s.fill, { width: `${pct}%`, backgroundColor: colors.ink }]}
          />
        </View>
        <Label variant="label" style={s.ink}>
          {t("left")} {goal - totals.kcal} {t("kcal")}
        </Label>
      </View>
      <View style={[s.card, s.row]}>
        {(
          [
            ["p", 130, colors.primary],
            ["f", 100, colors.pink],
            ["c", 345, colors.blue],
          ] as const
        ).map(([k, max, color]) => (
          <View key={k} style={s.flex}>
            <Label variant="caption">{t(k)}</Label>
            <Label variant="label">
              {totals[k]} {t("g")}
            </Label>
            <View style={s.track}>
              <View
                style={[
                  s.fill,
                  {
                    width: `${(totals[k] / max) * 100}%`,
                    backgroundColor: color,
                  },
                ]}
              />
            </View>
            <Label variant="caption">
              / {max} {t("g")}
            </Label>
          </View>
        ))}
      </View>
      <Button title={t("diary")} onPress={() => router.navigate("/food")} />
      {next ? (
        <>
          <Label variant="label">{t("next")}</Label>
          <Tile
            icon={next.icon}
            title={t(next.key)}
            detail={next.time}
            action={() => router.navigate("/food")}
          />
        </>
      ) : (
        <Label>{t("done")}</Label>
      )}
      <Tile
        icon="⚖️"
        title={weights[6].toLocaleString(i18n.language) + " / 72 " + t("kg")}
        detail={t("progress")}
        action={() => router.navigate("/progress")}
      />
      <Label>{t("intro")}</Label>
      <Label variant="label">{t("pick")}</Label>
      <Tile
        icon={meals[3].icon}
        title={t("burger")}
        detail={t("recipes")}
        action={() => router.navigate("/recipes")}
      />
    </Page>
  );
}
