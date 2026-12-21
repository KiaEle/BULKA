import { getPermissionsAsync } from "expo-notifications";
import { useSQLiteContext } from "expo-sqlite";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AppState, Alert, Linking, Switch, View } from "react-native";
import { Page, s } from "../dashboard";
import { Chip, Field } from "../diaryUI";
import { Button, Label } from "../ui";
import { useProfile } from "../profile/context";
import { loadSettings, sync } from "../reminders";
import { defaults, plan, slots, quiet } from "../reminderPlan";

export default function Reminders() {
  const { profile } = useProfile();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [stored] = useState(() => loadSettings(profile?.meals));
  const [data, update] = useState(
    () => stored ?? defaults(profile?.meals ?? 3),
  );
  const [invalid, warn] = useState(false);
  function set(next: typeof data) {
    warn(false);
    update(next);
  }
  const [busy, working] = useState(false);
  const db = useSQLiteContext();
  const [access, status] = useState<
    "allowed" | "denied" | "unasked" | "unknownAccess"
  >("unknownAccess");
  useEffect(() => {
    let alive = true;
    const check = () =>
      void getPermissionsAsync()
        .then((p) => {
          if (alive)
            status(
              p.granted
                ? "allowed"
                : p.status === "denied"
                  ? "denied"
                  : "unasked",
            );
        })
        .catch(() => {
          if (alive) status("unknownAccess");
        });
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  if (!profile) return null;
  const tone = profile;
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }
  async function save() {
    if (busy) return;
    try {
      plan(data);
    } catch {
      warn(true);
      return Alert.alert(t("invalidSchedule"));
    }
    warn(false);
    working(true);
    try {
      await sync(db, tone, data);
      back();
    } catch (e) {
      set({ ...data, enabled: false });
      if (e instanceof Error && e.message === "denied") status("denied");
      if (e instanceof Error && e.message === "denied")
        Alert.alert(t("denied"), t("deniedHint"), [
          { text: t("cancel"), style: "cancel" },
          { text: t("settings"), onPress: () => void Linking.openSettings() },
        ]);
      else Alert.alert(t("scheduleError"));
    } finally {
      working(false);
    }
  }
  return (
    <Page demo={false} title={t("reminders")}>
      {!stored && <Label accessibilityRole="alert">{t("badSchedule")}</Label>}
      <Label variant="caption">{t("whyRemind")}</Label>
      <View style={s.card}>
        <Label variant="label">
          {t("iosAccess")} · {t(access)}
        </Label>
        {access !== "unasked" && (
          <Button
            variant="text"
            title={t("settings")}
            onPress={() => void Linking.openSettings()}
          />
        )}
      </View>
      <View style={[s.card, s.row]}>
        <View style={s.flex}>
          <Label variant="label">{t("enableReminders")}</Label>
          <Label variant="caption">
            {tone.mode === "silent" ? t("neutral") : t("dealOn")}
          </Label>
        </View>
        <Switch
          accessibilityLabel={t("enableReminders")}
          value={data.enabled}
          disabled={busy}
          onValueChange={(enabled) => set({ ...data, enabled })}
        />
      </View>
      {data.enabled && (
        <>
          <View style={s.card}>
            <View style={s.row}>
              <View style={s.flex}>
                <Label variant="label">{t("smart")}</Label>
              </View>
              <Switch
                accessibilityLabel={t("smart")}
                disabled={busy}
                value={!!data.smart}
                onValueChange={(smart) => set({ ...data, smart })}
              />
            </View>
            <Label variant="caption">{t("smartHint")}</Label>
          </View>
          <Label variant="label">{t("weekdays")}</Label>
          <View style={[s.row, s.wrap, { justifyContent: "flex-start" }]}>
            {[2, 3, 4, 5, 6, 7, 1].map((n) => (
              <Chip
                key={n}
                title={new Date(2026, 0, 3 + n, 12).toLocaleDateString(
                  i18n.language,
                  { weekday: "short" },
                )}
                selected={data.days.includes(n)}
                onPress={() =>
                  set({
                    ...data,
                    days: data.days.includes(n)
                      ? data.days.filter((d) => d !== n)
                      : [...data.days, n],
                  })
                }
              />
            ))}
          </View>
          <Label variant="caption">{t("timeHint")}</Label>
          <View style={s.card}>
            {slots.map((slot, i) => (
              <View key={i}>
                <Field
                  clock
                  title={t(slot) + (slot === "snack" ? " " + (i + 1) / 2 : "")}
                  value={data.times[i]}
                  change={(time) => {
                    set({
                      ...data,
                      times: data.times.map((v, k) => (k === i ? time : v)),
                    });
                  }}
                />
                {data.times[i].length === 5 &&
                  quiet(data.times[i], data.from, data.until) && (
                    <Label variant="caption">{t("mutedSlot")}</Label>
                  )}
              </View>
            ))}
          </View>
          <Label variant="label">{t("quietHours")}</Label>
          <View style={s.row}>
            {(["from", "until"] as const).map((field) => (
              <View key={field} style={s.flex}>
                <Field
                  clock
                  title={t(field)}
                  value={data[field]}
                  change={(v) => set({ ...data, [field]: v })}
                />
              </View>
            ))}
          </View>
          <Label variant="caption">{t("quietHint")}</Label>
        </>
      )}
      {invalid && data.enabled && (
        <Label accessibilityRole="alert">{t("invalidSchedule")}</Label>
      )}
      {busy ? (
        <Label>{t("saving")}</Label>
      ) : (
        <>
          <Button title={t("saveReminders")} onPress={() => void save()} />
          <Button title={t("cancel")} variant="text" onPress={back} />
        </>
      )}
    </Page>
  );
}
