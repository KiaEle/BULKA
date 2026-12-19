import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { languages } from "../i18n";
import { Screen, Label, Button } from "../ui";
export default function Language() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  return (
    <Screen>
      <Label accessibilityRole="header" variant="heading">
        {t("language")}
      </Label>
      {Object.entries(languages).map(([code, title]) => (
        <Button
          key={code}
          title={title}
          selected={i18n.language === code}
          onPress={() => void i18n.changeLanguage(code)}
        />
      ))}
      <Button
        title={t("back")}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />
    </Screen>
  );
}
