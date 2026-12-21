import { feedback, useReduced, animateLayout } from "../../motion";
import { SwipeEntry } from "../../SwipeEntry";
import { useState } from "react";
import { useRouter } from "expo-router";
import { useToday } from "../../useToday";
import { useSQLiteContext } from "expo-sqlite";
import { Alert, View } from "react-native";
import { EmptyState, Disclosure, Page, Tile, s } from "../../dashboard";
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
  const reduced = useReduced();
  const router = useRouter();
  const db = useSQLiteContext();
  const { t, fmt, calories, macros, mealName, date } = useDiaryLabels();
  const [selected, select] = useState<string | null>(null);
  const [limit, more] = useState(30);
  const [history, show] = useState(false);
  const [edit, setEdit] = useState<{
    entry?: Entry;
    meal: string;
    day: string;
  } | null>(null);
  const [opened, open] = useState<number | null>(null);
  const [, refresh] = useState(0);
  const today = useToday();
  const day = selected ?? today;
  function go(key: string) {
    open(null);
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
        <Button variant="text" title={t("back")} onPress={() => show(false)} />
        {days.length === 0 && <Label>{t("emptyHistory")}</Label>}
        {days.slice(0, limit).map(({ day: key }) => (
          <Chip
            key={key}
            title={date(key)}
            selected={key === day}
            onPress={() => go(key)}
          />
        ))}
        {days.length > limit && (
          <Chip title={t("showMore")} onPress={() => more(limit + 30)} />
        )}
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
      {entries.length ? (
        <Label variant="caption">{t("entryHint")}</Label>
      ) : (
        <EmptyState icon="🍽️" text={t("emptyDay")} />
      )}
      {groups.map((meal) => {
        const items = entries.filter((e) => e.meal === meal);
        return (
          <Disclosure
            key={meal}
            title={mealName(meal)}
            detail={items.length ? calories(sum(items)) : undefined}
            action={
              <Chip
                title="＋"
                label={t("addEntry") + " · " + mealName(meal)}
                onPress={() => setEdit({ meal, day })}
              />
            }
          >
            {!items.length && <Label variant="caption">{t("emptyMeal")}</Label>}
            {items.map((entry) => (
              <SwipeEntry
                key={entry.entryId}
                name={entry.name}
                open={opened === entry.entryId}
                toggle={(next) => open(next ? entry.entryId : null)}
                remove={() => {
                  open(null);
                  Alert.alert(
                    t("deleteEntry"),
                    entry.name +
                      " · " +
                      fmt(entry.grams) +
                      " " +
                      t("g") +
                      "\n" +
                      t("confirmEntry"),
                    [
                      { text: t("cancel"), style: "cancel" },
                      {
                        text: t("deleteEntry"),
                        style: "destructive",
                        onPress: () => {
                          try {
                            repo.remove(entry.entryId);
                            animateLayout(reduced);
                            feedback();
                            refresh((n) => n + 1);
                          } catch {
                            Alert.alert(t("saveError"));
                          }
                        },
                      },
                    ],
                  );
                }}
              >
                <Tile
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
                  action={() => {
                    open(null);
                    setEdit({ meal, entry, day });
                  }}
                />
              </SwipeEntry>
            ))}
          </Disclosure>
        );
      })}
    </Page>
  );
}
