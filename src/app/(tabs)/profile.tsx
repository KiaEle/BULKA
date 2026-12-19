import { Page, Tile } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label, Button } from "../../ui";
import { useRouter } from "expo-router";
import { languages } from "../../i18n";
import { useProfile } from "../../profile/context";
import { Summary } from "../../profile/Summary";
export default function Profile() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile } = useProfile();
  if (!profile) return null;
  return (
    <Page title={t("profile")} demo={false}>
      <Summary data={profile} />
      <Button title={t("edit")} onPress={() => router.push("/setup")} />
      <Tile
        title={t("language")}
        detail={i18n.language === "ru" ? languages.ru : languages.en}
        icon="🌐"
        action={() => router.push("/language")}
      />
      <Label variant="caption">{t("demoInfo")}</Label>
    </Page>
  );
}
