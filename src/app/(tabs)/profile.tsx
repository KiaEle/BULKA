import { Page, Tile } from "../../dashboard";
import { useTranslation } from "react-i18next";
import { Label, Button } from "../../ui";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { storage } from "../../db/storage";
import { languages } from "../../i18n";
import { useProfile } from "../../profile/context";
import { Summary } from "../../profile/Summary";
export default function Profile() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile } = useProfile();
  const db = useSQLiteContext();
  const [saved, setSaved] = useState(() => storage(db).nutrition());
  useFocusEffect(
    useCallback(() => {
      setSaved(storage(db).nutrition());
    }, [db]),
  );
  if (!profile) return null;
  return (
    <Page title={t("profile")} demo={false}>
      <Summary data={profile} />
      {saved && (
        <Label>
          {saved.stale
            ? t("reviewPlan")
            : t("savedPlan") + " · " + saved.kcal + " " + t("kcal")}
        </Label>
      )}
      <Button
        title={t("nutrition")}
        onPress={() => router.push("/nutrition")}
      />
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
