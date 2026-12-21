import { MotionProvider, useReduced } from "../motion";
import { useReminderSync } from "../reminders";
import i18n from "../i18n";
import {
  SQLiteProvider,
  useSQLiteContext,
  type SQLiteDatabase,
} from "expo-sqlite";
import { ProfileContext } from "../profile/context";
import { migrate, storage } from "../db/storage";
import { useState } from "react";
import { Screen, Label, Button } from "../ui";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../theme";
async function initialize(db: SQLiteDatabase) {
  migrate(db);
  const language = storage(db).language();
  if (language) await i18n.changeLanguage(language);
}
export default function Layout() {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <Screen>
        <Label accessibilityRole="alert">{i18n.t("dbError")}</Label>
        <Button title={i18n.t("retry")} onPress={() => setFailed(false)} />
      </Screen>
    );
  return (
    <SQLiteProvider
      databaseName="bulka.db"
      options={{ enableChangeListener: true }}
      onInit={initialize}
      onError={(error) => {
        console.error(error);
        setFailed(true);
      }}
    >
      <StatusBar style="light" />
      <MotionProvider>
        <Routes />
      </MotionProvider>
    </SQLiteProvider>
  );
}
function Routes() {
  const reduced = useReduced();
  const db = useSQLiteContext();
  const [profile, setProfile] = useState(() => storage(db).profile());
  useReminderSync(profile);
  return (
    <ProfileContext.Provider
      value={{
        profile,
        hasHistory: !!db.getFirstSync("SELECT 1 FROM weight_entry LIMIT 1"),
        reload() {
          setProfile(storage(db).profile());
        },
        save(p) {
          storage(db).saveProfile(p, i18n.language === "ru" ? "ru" : "en");
          setProfile(storage(db).profile());
        },
      }}
    >
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduced ? "none" : "default",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!!profile}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="language" />
          <Stack.Screen name="nutrition" />
          <Stack.Screen name="planner" />
          <Stack.Screen name="reminders" />
        </Stack.Protected>
        <Stack.Screen name="setup" />
      </Stack>
    </ProfileContext.Provider>
  );
}
