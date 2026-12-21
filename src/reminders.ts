import {
  addDatabaseChangeListener,
  useSQLiteContext,
  type SQLiteDatabase,
} from "expo-sqlite";
import { dayKey, diary, type Planned } from "./db/diary";
import { recipeIdeas } from "./catalog";
import { upcoming, type Reminder } from "./reminderPlan";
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
import { decodeSettings, defaults, plan, type Settings } from "./reminderPlan";
const key = "bulka.reminders.v1";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export function loadSettings(meals?: number | null): Settings | null {
  const value = Store.getItemSync(key);
  return value !== null ? decodeSettings(value) : defaults(meals ?? 3);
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
export function sync(db: SQLiteDatabase, tone: Tone, draft?: Settings) {
  const job = queue.then(async () => {
    const s = draft ?? loadSettings();
    if (!s) {
      await clear();
      return;
    }
    if (!draft && !s.enabled) return;
    const base = plan(s);
    const now = new Date(),
      today = dayKey(now);
    const items: Reminder[] =
      s.smart && s.enabled
        ? upcoming(
            base,
            now,
            diary(db).entries(today),
            db.getAllSync<Planned>(
              "SELECT * FROM meal_plan WHERE day>=? AND day<date(?, '+56 days') ORDER BY day,time,id",
              today,
              today,
            ),
          )
        : base;
    const stamp = JSON.stringify([
      "deal-v1",
      s,
      items,
      tone.mode,

      i18n.language,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      new Date().getTimezoneOffset(),
      new Date().toDateString(),
    ]);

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
    if (!draft && Store.getItemSync(key + ".stamp") === stamp) return;
    const pool = phrases(i18n.language === "ru" ? ru : en, tone, "meal");
    let prev: number | undefined;
    try {
      const id = (r: Reminder) =>
        key + "." + (r.at ?? r.weekday) + "." + r.index;
      const existing = (await N.getAllScheduledNotificationsAsync()).filter(
        (r) => r.identifier.startsWith(key + "."),
      );
      const keep = new Set(items.map(id));
      for (const old of existing)
        if (!keep.has(old.identifier))
          await N.cancelScheduledNotificationAsync(old.identifier);
      for (const item of items) {
        const { slot, weekday, hour, minute, at, dish } = item;
        if (at !== undefined && at <= Date.now()) continue;
        const recipe = recipeIdeas.find((r) => r.key === dish);
        const title =
          "BULKA · " +
          i18n.t(slot) +
          (recipe ? " · " + i18n.t(recipe.key) : "");
        const signature = JSON.stringify([
          "deal-v1",
          title,
          tone.mode,

          i18n.language,
          hour,
          minute,
        ]);
        if (
          existing.some(
            (r) =>
              r.identifier === id(item) &&
              r.content.data?.signature === signature,
          )
        )
          continue;
        const weight = slot === "logWeight";
        let body = i18n.t(weight ? "weighBody" : "mealBody");
        if (!weight && pool.length) {
          prev = draw(pool.length, prev);
          body = pool[prev];
        }
        await N.scheduleNotificationAsync({
          identifier: id(item),
          content: {
            title,
            body,
            sound: "default",
            data: { signature, section: weight ? "progress" : "food" },
          },
          trigger:
            at !== undefined
              ? {
                  type: N.SchedulableTriggerInputTypes.DATE,
                  date: new Date(at),
                }
              : {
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
  const db = useSQLiteContext();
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
  const mode = tone?.mode;
  useEffect(() => {
    if (!mode) return;
    const refresh = () =>
      void sync(db, { mode, rough: false }).catch(() =>
        Alert.alert(i18n.t("scheduleError")),
      );
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    let pending = false;
    const changes = addDatabaseChangeListener(({ tableName }) => {
      if (pending || !["meal_entry", "meal_plan", "meal"].includes(tableName))
        return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        refresh();
      });
    });
    return () => {
      sub.remove();
      changes.remove();
    };
  }, [db, mode, i18n, i18n.language]);
}
