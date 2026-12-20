import { useState } from "react";
import { useRouter } from "expo-router";
import { useToday } from "../../useToday";
import { useSQLiteContext } from "expo-sqlite";
import { View } from "react-native";
import { Page, Tile, s } from "../../dashboard";
import { Label, Button } from "../../ui";
import { Chip, useDiaryLabels } from "../../diaryUI";
import {
  dailySummary,
  servingMass,
  diary,
  portion,
  shift,
  sum,
  kinds,
  type Entry,
} from "../../db/diary";
import { storage } from "../../db/storage";
import { EntryEditor } from "../../EntryEditor";

export default function Food() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { t, fmt, calories, macros, mealName, date } = useDiaryLabels();
  const [selected, select] = useState<string | null>(null);
  const [history, show] = useState(false);
  const [edit, setEdit] = useState<{
    entry?: Entry;
    meal: string;
    day: string;
  } | null>(null);
  const today = useToday();
  const day = selected ?? today;
  function go(key: string) {
    select(key === today ? null : key);
    show(false);
  }
  const repo = diary(db);
  if (edit)
    return (
      <EntryEditor
        {...edit}
        close={(destination) => {
          if (destination) go(destination);
          setEdit(null);
        }}
      />
    );
  const days = history ? repo.days() : [];
  if (history)
    return (
      <Page key="history" demo={false} title={t("history")}>
        <Button title={t("back")} onPress={() => show(false)} />
        {days.length === 0 && <Label>{t("emptyHistory")}</Label>}
        {days.map(({ day: key }) => (
          <Chip
            key={key}
            title={date(key)}
            selected={key === day}
            onPress={() => go(key)}
          />
        ))}
      </Page>
    );
  const entries = repo.entries(day);
  const { total, balance } = dailySummary(
    entries,
    day === today ? storage(db).nutrition() : null,
  );
  const groups = Array.from(new Set([...kinds, ...entries.map((e) => e.meal)]));
  return (
    <Page key={day} demo={false} title={t("food")}>
      <View style={s.row}>
        <Chip
          title="‹"
          label={t("previousDay")}
          onPress={() => go(shift(day, -1))}
        />
        <Label variant="label" style={[s.flex, { textAlign: "center" }]}>
          {date(day)}
        </Label>
        {day < today ? (
          <Chip
            title="›"
            label={t("followingDay")}
            onPress={() => go(shift(day, 1))}
          />
        ) : (
          <Label variant="badge">{t("today")}</Label>
        )}
      </View>
      <View style={[s.row, s.wrap]}>
        <Chip title={t("history")} onPress={() => show(true)} />
        {day !== today && <Chip title={t("today")} onPress={() => go(today)} />}
      </View>
      <View style={s.hero}>
        <Label variant="heading" style={s.ink}>
          {calories(total)}
        </Label>
        <Label variant="label" style={s.ink}>
          {macros(total)}
        </Label>
        {balance !== null && (
          <Label style={s.ink}>
            {t(balance < 0 ? "aboveGoal" : "remainingGoal")} ·{" "}
            {fmt(Math.abs(balance))} {t("kcal")}
          </Label>
        )}
      </View>
      <Button
        title={t("addEntry")}
        onPress={() => setEdit({ meal: "breakfast", day })}
      />
      <Button
        title={t("planner")}
        selected={false}
        onPress={() => router.push({ pathname: "/planner", params: { day } })}
      />
      <Label variant="caption">
        {t(entries.length ? "entryHint" : "emptyDay")}
      </Label>
      {groups.map((meal) => {
        const items = entries.filter((e) => e.meal === meal);
        return (
          <View key={meal} style={s.card}>
            <View style={s.row}>
              <View style={s.flex}>
                <Label variant="label">{mealName(meal)}</Label>
                {items.length > 0 && (
                  <Label variant="caption">{calories(sum(items))}</Label>
                )}
              </View>
              <Chip
                title="＋"
                label={t("addEntry") + " · " + mealName(meal)}
                onPress={() => setEdit({ meal, day })}
              />
            </View>
            {items.map((entry) => (
              <Tile
                key={entry.entryId}
                icon="·"
                title={entry.name}
                detail={
                  (servingMass(entry)
                    ? t("servings") +
                      " · " +
                      fmt(entry.grams / servingMass(entry))
                    : fmt(entry.grams) + " " + t("g")) +
                  " · " +
                  calories(portion(entry, entry.grams))
                }
                action={() => setEdit({ meal, entry, day })}
              />
            ))}
          </View>
        );
      })}
    </Page>
  );
}
