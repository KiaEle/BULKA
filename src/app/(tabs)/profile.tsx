import { Page, Tile, s } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label } from "../../ui";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { languages } from "../../i18n";
import { goal } from "../../demo";
export default function Profile() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  return (
    <Page title={t("profile")}>
      <View style={s.hero}>
        <Label variant="heading" style={s.ink}>
          {t("name")}
        </Label>
        <Label style={s.ink}>
          {t("target")} 72 {t("kg")} · {goal} {t("kcal")}
        </Label>
      </View>
      <Tile
        title={t("language")}
        detail={i18n.language === "ru" ? languages.ru : languages.en}
        icon="🌐"
        action={() => router.push("/language")}
      />
      <Label variant="caption">{t("note")}</Label>
    </Page>
  );
}
