import { useRouter } from "expo-router";
import * as N from "expo-notifications";
import Store from "expo-sqlite/kv-store";
import { useEffect } from "react";
import { Alert, AppState } from "react-native";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import ru from "./i18n/motivation.ru.json";
import en from "./i18n/motivation.en.json";
import { draw, phrases, type Tone } from "./motivation";
import { defaults, plan, type Settings } from "./reminderPlan";
const key = "bulka.reminders.v1";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export function loadSettings(meals?: number | null): Settings {
  const value = Store.getItemSync(key);
  return value ? JSON.parse(value) : defaults(meals ?? 3);
}
async function clear() {
  const all = await N.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((r) => r.identifier.startsWith(key))
      .map((r) => N.cancelScheduledNotificationAsync(r.identifier)),
  );
}
let queue = Promise.resolve();
export function sync(tone: Tone, draft?: Settings) {
  const job = queue.then(async () => {
    const s = draft ?? loadSettings();
    if (!draft && !s.enabled) return;
    const items = plan(s);
    const stamp = JSON.stringify([
      s,
      tone.mode,
      tone.rough,
      i18n.language,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      new Date().getTimezoneOffset(),
      new Date().toDateString(),
    ]);
    if (!draft && Store.getItemSync(key + ".stamp") === stamp) return;
    if (s.enabled) {
      let permission = await N.getPermissionsAsync();
      if (!permission.granted && draft && permission.canAskAgain)
        permission = await N.requestPermissionsAsync();
      if (!permission.granted) {
        await clear();
        Store.setItemSync(key, JSON.stringify({ ...s, enabled: false }));
        if (draft) throw Error("denied");
        return;
      }
    }
    const pool = phrases(i18n.language === "ru" ? ru : en, tone, "meal");
    let prev: number | undefined;
    try {
      await clear();
      for (const { index, slot, weekday, hour, minute } of items) {
        const weight = slot === "logWeight";
        let body = i18n.t(weight ? "weighBody" : "mealBody");
        if (!weight && pool.length) {
          prev = draw(pool.length, prev);
          body = pool[prev];
        }
        await N.scheduleNotificationAsync({
          identifier: key + "." + weekday + "." + index,
          content: {
            title: "BULKA · " + i18n.t(slot),
            body,
            sound: "default",
            data: { section: weight ? "progress" : "food" },
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.WEEKLY,
            weekday,
            hour,
            minute,
          },
        });
      }
      Store.setItemSync(key, JSON.stringify(s));
      Store.setItemSync(key + ".stamp", stamp);
    } catch (e) {
      Store.setItemSync(key, JSON.stringify({ ...s, enabled: false }));
      await clear();
      throw e;
    }
  });
  queue = job.catch(() => {});
  return job;
}
export function useReminderSync(tone: Tone | null) {
  const { i18n } = useTranslation();
  const router = useRouter();
  const response = N.useLastNotificationResponse();
  useEffect(() => {
    if (!tone || !response) return;
    const request = response.notification.request;
    if (!request.identifier.startsWith(key + ".")) return;
    N.clearLastNotificationResponse();
    router.navigate(
      request.content.data?.section === "progress" ? "/progress" : "/food",
    );
  }, [response, router, tone]);
  const mode = tone?.mode,
    rough = tone?.rough;
  useEffect(() => {
    if (!mode || rough === undefined) return;
    const refresh = () =>
      void sync({ mode, rough }).catch(() =>
        Alert.alert(i18n.t("scheduleError")),
      );
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => sub.remove();
  }, [mode, rough, i18n, i18n.language]);
}
