import { DishPhoto } from "../KitchenArt";
import { useState, useRef } from "react";
import { Alert, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Disclosure, Page, s } from "../dashboard";
import { Button, Label } from "../ui";
import { Chip, Field, useDiaryLabels } from "../diaryUI";
import { diary, kinds, shift, sum, validDay, type Planned } from "../db/diary";
import {
  Catalog,
  Portions,
  RecipeDetails,
  type Selection,
} from "../RecipeDetails";
import { recipeIdeas, recipeFacts, snapshot, type Dish } from "../catalog";
import nutrients from "../nutrients.json";
import { useToday } from "../useToday";

type Draft = Selection & {
  id?: number;
  day: string;
  time: string;
  meal: string;
  custom: string;
};
const times = {
  breakfast: "08:00",
  lunch: "13:00",
  dinner: "19:00",
  snack: "16:00",
};
function form(selection: Selection, day: string, old?: Planned): Draft {
  const meal = kinds.find((k) => k === selection.dish.tags[0]) ?? "snack";
  return {
    ...selection,
    day,
    id: old?.id,
    time: old?.time ?? times[meal],
    meal: old?.meal.startsWith("custom:") ? "customMeal" : (old?.meal ?? meal),
    custom: old?.meal.startsWith("custom:") ? old.meal.slice(7) : "",
  };
}
function dishFor(item: Planned) {
  return recipeIdeas.find((d) => d.key === item.dish);
}
export default function Planner() {
  const { t, fmt, calories, mealName, date } = useDiaryLabels();
  const router = useRouter();
  const params = useLocalSearchParams<{
    cookId?: string;
    dish?: string;
    count?: string;
    day?: string;
  }>();
  const today = useToday();
  const repo = diary(useSQLiteContext());
  const [day, setDay] = useState(() =>
    params.day && validDay(params.day) ? params.day : today,
  );
  const [draft, setDraft] = useState<Draft | null>(() => {
    const dish = recipeIdeas.find((d) => d.key === params.dish);
    const n = Number(params.count);
    return dish
      ? form(
          {
            dish,
            count: n >= 0.5 && n <= 10 && Number.isInteger(2 * n) ? n : 1,
          },
          day,
        )
      : null;
  });
  const [browse, setBrowse] = useState<Planned | "new" | null>(null);
  const [cooking, cook] = useState<Selection | null>(() => {
    if (!params.cookId) return null;
    const item = repo.plans(day).find((p) => String(p.id) === params.cookId);
    const dish = item && dishFor(item);
    return item && dish ? { dish, count: item.servings } : null;
  });
  const [dates, showDates] = useState(false);
  const [, refresh] = useState(0);
  const submitted = useRef(false);
  function run(fn: () => void) {
    try {
      fn();
      refresh((n) => n + 1);
    } catch {
      Alert.alert(t("saveError"));
    }
  }
  function select(value: Selection) {
    submitted.current = false;
    setDraft(form(value, day, browse && browse !== "new" ? browse : undefined));
    setBrowse(null);
  }
  function navigateDay(key: string, change: (key: string) => void) {
    return (
      <View style={s.card}>
        <View style={s.row}>
          <Chip
            title="‹"
            label={t("previousDay")}
            onPress={() => change(shift(key, -1))}
          />
          <Label variant="label">{date(key)}</Label>
          <Chip
            title="›"
            label={t("followingDay")}
            onPress={() => change(shift(key, 1))}
          />
        </View>
        <View style={[s.row, s.wrap]}>
          <Chip
            title={t("today")}
            selected={key === today}
            onPress={() => change(today)}
          />
          <Chip
            title={t("tomorrow")}
            selected={key === shift(today, 1)}
            onPress={() => change(shift(today, 1))}
          />
        </View>
      </View>
    );
  }
  if (browse)
    return <Catalog planning pick={select} cancel={() => setBrowse(null)} />;
  if (cooking)
    return (
      <Page key="cook" demo={false} title={t(cooking.dish.key)}>
        <Chip title={t("back")} onPress={() => cook(null)} />
        <RecipeDetails
          dish={cooking.dish}
          initial={cooking.count}
          close={() => cook(null)}
        />
      </Page>
    );
  if (draft) {
    const { dish, count, meal, time, custom } = draft;
    const update = (change: Partial<Draft>) =>
      setDraft({ ...draft, ...change });
    function save(value: Draft) {
      if (submitted.current) return;
      const clock = time.trim().replace(/^(\d{2})(\d{2})$/, "$1:$2");
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))
        return Alert.alert(t("wrongTime"));
      if (meal === "customMeal" && !custom.trim())
        return Alert.alert(t("noMeal"));
      run(() => {
        repo.schedule(
          {
            day: value.day,
            time: clock,
            meal: meal === "customMeal" ? "custom:" + custom.trim() : meal,
            dish: dish.key,
            servings: count,
          },
          value.id,
        );
        submitted.current = true;
        setDay(value.day);
        setDraft(null);
      });
    }
    return (
      <Page key="draft" demo={false} title={t("planDish")}>
        <Chip title={t("cancel")} onPress={() => setDraft(null)} />
        <View style={s.card}>
          <Label variant="label">
            {dish.icon} {t(dish.key)}
          </Label>
          <Portions count={count} change={(n) => update({ count: n })} />
          <Label style={s.lime}>
            ≈ {calories(recipeFacts(dish, nutrients, count).totals)}
          </Label>
        </View>
        <Label variant="caption">{t("scheduleDay")}</Label>
        {navigateDay(draft.day, (day) => update({ day }))}
        <View style={[s.row, s.wrap]}>
          {[...kinds, "customMeal" as const].map((k) => (
            <Chip
              key={k}
              title={t(k)}
              selected={meal === k}
              onPress={() =>
                update({
                  meal: k,
                  ...(k !== "customMeal" && Object.values(times).includes(time)
                    ? { time: times[k] }
                    : {}),
                })
              }
            />
          ))}
        </View>
        {meal === "customMeal" && (
          <Field
            title={t("mealTitle")}
            value={custom}
            change={(custom) => update({ custom })}
          />
        )}
        <Field
          title={t("timePlan")}
          value={time}
          change={(time) => update({ time })}
        />
        <Button title={t("saveSchedule")} onPress={() => save(draft)} />
      </Page>
    );
  }
  const list = repo.plans(day);
  const remaining = list.reduce((n, p) => {
    const dish = dishFor(p);
    return !p.entry_id && !p.skipped && dish
      ? n + recipeFacts(dish, nutrients, p.servings).totals.kcal
      : n;
  }, 0);
  function actions(item: Planned, dish: Dish) {
    const selection = { dish, count: item.servings };
    return (
      <View style={[s.row, s.wrap]}>
        <Chip title={t("cookPlan")} onPress={() => cook(selection)} />
        {!item.entry_id && (
          <>
            {item.skipped ? (
              <Chip
                title={t("restorePlan")}
                onPress={() => run(() => repo.skip(item.id, false))}
              />
            ) : (
              <>
                {day <= today && (
                  <Chip
                    title={t("eatPlan")}
                    selected
                    onPress={() =>
                      run(() =>
                        repo.eat(
                          item.id,
                          snapshot(dish, nutrients, t(dish.key)),
                        ),
                      )
                    }
                  />
                )}
                <Chip
                  title={t("replacePlan")}
                  onPress={() => setBrowse(item)}
                />
                <Chip
                  title={t("movePlan")}
                  onPress={() => {
                    submitted.current = false;
                    setDraft(form(selection, day, item));
                  }}
                />
                <Chip
                  title={t("skipPlan")}
                  onPress={() => run(() => repo.skip(item.id, true))}
                />
              </>
            )}
            <Chip
              title={t("removePlan")}
              onPress={() =>
                Alert.alert(t("removePlan"), t(dish.key), [
                  { text: t("cancel"), style: "cancel" },
                  {
                    text: t("removePlan"),
                    style: "destructive",
                    onPress: () => run(() => repo.removePlan(item.id)),
                  },
                ])
              }
            />
          </>
        )}
      </View>
    );
  }
  return (
    <Page key={"schedule" + day} title={t("planner")} demo={false}>
      <Chip
        title={t("back")}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/food")
        }
      />
      {navigateDay(day, setDay)}
      {repo.planDays().length > 0 && (
        <Chip
          title={t("planDates")}
          selected={dates}
          onPress={() => showDates(!dates)}
        />
      )}
      {dates &&
        repo.planDays().map((p) => (
          <Chip
            key={p.day}
            title={date(p.day)}
            selected={p.day === day}
            onPress={() => {
              setDay(p.day);
              showDates(false);
            }}
          />
        ))}
      <View style={s.hero}>
        <Label variant="label" style={s.ink}>
          {t("plannedOnly")} · {fmt(remaining)} {t("kcal")}
        </Label>
        <Label style={s.ink}>
          {t("loggedOnly")} · {calories(sum(repo.entries(day)))}
        </Label>
      </View>
      <Label variant="caption">
        {t(list.length ? "planHint" : "planEmpty")}
      </Label>
      <Button title={t("planDish")} onPress={() => setBrowse("new")} />
      {list.map((item) => {
        const dish = dishFor(item);
        if (!dish) return null;
        return (
          <Disclosure
            key={item.id}
            title={
              item.time +
              " · " +
              mealName(item.meal) +
              " · " +
              t(
                item.entry_id
                  ? "cooked"
                  : item.skipped
                    ? "skipped"
                    : "scheduled",
              )
            }
            detail={
              dish.icon +
              " " +
              t(dish.key) +
              " · " +
              t("servings") +
              " · " +
              fmt(item.servings) +
              " · ≈ " +
              calories(recipeFacts(dish, nutrients, item.servings).totals)
            }
          >
            <DishPhoto wide dish={dish} />
            {actions(item, dish)}
          </Disclosure>
        );
      })}
    </Page>
  );
}
