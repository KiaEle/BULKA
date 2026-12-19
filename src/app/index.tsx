import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Screen, Label, Button } from "../ui";
import { brand } from "../brand";
import { space } from "../theme";
export default function Start() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen>
      <View style={{ gap: space.sm, marginBottom: space.xl }}>
        <Label
          accessibilityRole="header"
          variant="brand"
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {brand.name}
        </Label>
        <Label variant="slogan">{brand.slogan}</Label>
      </View>
      <Label>{t("intro")}</Label>
      <Button title={t("language")} onPress={() => router.push("/language")} />
    </Screen>
  );
}
