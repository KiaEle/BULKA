import { TonePicker } from "../../motivation-ui";
import type { Tone } from "../../motivation";
import { Alert } from "react-native";
import { Disclosure, Page, Tile } from "../../dashboard";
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
      <Disclosure
        title={profile.nickname || t("personal")}
        detail={t(profile.goal)}
      >
        <Summary data={profile} />
        <Button
          variant="secondary"
          title={t("edit")}
          onPress={() => router.push("/setup")}
        />
      </Disclosure>
      <Tile
        icon="🔔"
        title={t("reminders")}
        detail={t("reminderDetail")}
        action={() => router.push("/reminders")}
      />
      <Tile
        icon="😈"
        title={t("tone")}
        detail={t(profile.mode === "silent" ? "silent" : "dealOn")}
        action={() => setTone({ mode: profile.mode, rough: profile.rough })}
      />
      <Tile
        icon="🔥"
        title={t("nutrition")}
        detail={
          saved
            ? saved.stale
              ? t("reviewPlan")
              : t("savedPlan") + " · " + saved.kcal + " " + t("kcal")
            : t("edit")
        }
        action={() => router.push("/nutrition")}
      />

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
