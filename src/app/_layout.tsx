import i18n from "../i18n";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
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
        <Label>{i18n.t("dbError")}</Label>
        <Button title={i18n.t("retry")} onPress={() => setFailed(false)} />
      </Screen>
    );
  return (
    <SQLiteProvider
      databaseName="bulka.db"
      onInit={initialize}
      onError={(error) => {
        console.error(error);
        setFailed(true);
      }}
    >
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </SQLiteProvider>
  );
}
