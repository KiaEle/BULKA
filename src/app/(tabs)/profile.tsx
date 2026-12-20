import { TonePicker } from "../../motivation-ui";
import type { Tone } from "../../motivation";
import { Alert } from "react-native";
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
  const [tone, setTone] = useState<Tone | null>(null);
  const { profile, save } = useProfile();
  const db = useSQLiteContext();
  const [saved, setSaved] = useState(() => storage(db).nutrition());
  useFocusEffect(
    useCallback(() => {
      setSaved(storage(db).nutrition());
    }, [db]),
  );
  if (!profile) return null;
  if (tone)
    return (
      <Page title={t("tone")} demo={false}>
        <TonePicker value={tone} onChange={setTone} />
        <Button
          title={t("saveTone")}
          onPress={() => {
            try {
              save({ ...profile, ...tone });
              setTone(null);
            } catch {
              Alert.alert(t("saveError"));
            }
          }}
        />
        <Button
          variant="text"
          title={t("cancel")}
          onPress={() => setTone(null)}
        />
      </Page>
    );
  return (
    <Page title={t("profile")} demo={false}>
      <Summary data={profile} />
      <Button
        variant="secondary"
        title={t("tone") + " · " + t(profile.mode)}
        onPress={() => setTone({ mode: profile.mode, rough: profile.rough })}
      />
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
