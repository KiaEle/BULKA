import { DishPhoto } from "./KitchenArt";
import { useState, useCallback } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Alert, View } from "react-native";
import { useTranslation } from "react-i18next";
import { diary } from "./db/diary";
import { EmptyState, Disclosure, Page, Tile, s } from "./dashboard";
import { Label, Button } from "./ui";
import { Chip, Field, useDiaryLabels } from "./diaryUI";
import {
  recipeIdeas,
  recipeSearch,
  wingPurchaseGrams,
  recipeFacts,
  matches,
  components,
  filters,
  type Dish,
} from "./catalog";
import nutrients from "./nutrients.json";
import ru from "./i18n/recipes.ru.json";
import en from "./i18n/recipes.en.json";
import foodRu from "./i18n/foods.ru.json";
import foodEn from "./i18n/foods.en.json";
export type Selection = { dish: Dish; count: number };
type PickDish = (value: Selection) => void;
function useFavorites() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const [ids, set] = useState(() => diary(db).favorites());
  useFocusEffect(
    useCallback(() => {
      set(diary(db).favorites());
    }, [db]),
  );
  return {
    ids,
    toggle(dish: Dish) {
      try {
        const repo = diary(db);
        repo.favoriteDish(dish, !ids.includes(dish.id));
        set(repo.favorites());
      } catch {
        Alert.alert(t("saveError"));
      }
    },
  };
}
function useCatalog() {
  const { i18n } = useTranslation();
  return {
    names: i18n.language === "ru" ? foodRu : foodEn,
    text: i18n.language === "ru" ? ru : en,
  };
}
export function Portions({
  count,
  change,
}: {
  count: number;
  change: (n: number) => void;
}) {
  const { t, fmt } = useDiaryLabels();
  return (
    <View style={s.row}>
      <Chip
        title="−"
        label={t("lessPortion")}
        onPress={() => change(Math.max(0.5, count - 0.5))}
      />
      <Label variant="label">
        {t("servings")} · {fmt(count)}
      </Label>
      <Chip
        title="＋"
        label={t("morePortion")}
        onPress={() => change(Math.min(10, count + 0.5))}
      />
    </View>
  );
}
export function RecipeDetails({
  dish,
  pick,
  close,
  planning = false,
  initial = 1,
}: {
  dish: Dish;
  pick?: PickDish;
  planning?: boolean;
  initial?: number;
  close: () => void;
}) {
  const { t, fmt, calories, macros } = useDiaryLabels();
  const { names, text } = useCatalog();
  const { ids, toggle } = useFavorites();
  const router = useRouter();
  const [count, change] = useState(initial);
  const recipe = text[dish.key];
  const purchase = wingPurchaseGrams(dish, count);
  const { totals } = recipeFacts(dish, nutrients, count);
  return (
    <View style={s.card}>
      <DishPhoto wide dish={dish} />
      <Label>{recipe.description}</Label>
      <View style={[s.row, s.wrap]}>
        <Label variant="caption">
          {t("minutes", { n: dish.minutes })} ·{" "}
          {t(dish.minutes > 15 ? "mediumDish" : "easyDish")}
        </Label>
        <Chip
          title={t(ids.includes(dish.id) ? "removeFav" : "addFav")}
          selected={ids.includes(dish.id)}
          onPress={() => {
            toggle(dish);
          }}
        />
      </View>
      {pick ? (
        <Portions count={count} change={change} />
      ) : (
        <Label>
          {t("servings")} · {fmt(count)}
        </Label>
      )}
      <View style={s.hero}>
        <Label variant="heading" style={s.ink}>
          ≈ {calories(totals)}
        </Label>
        <Label style={s.ink}>{macros(totals)}</Label>
      </View>
      {pick && (
        <Button
          title={t(planning ? "chooseDish" : "logDish")}
          onPress={() => pick({ dish, count })}
        />
      )}
      {pick && !planning && (
        <Button
          title={t("planDish")}
          selected={false}
          onPress={() =>
            router.push({
              pathname: "/planner",
              params: { dish: dish.key, count: String(count) },
            })
          }
        />
      )}
      <Label variant="label" style={s.lime}>
        {t("componentList")}
      </Label>
      {purchase !== null && (
        <Label variant="caption">{t("boneNote", { n: fmt(purchase) })}</Label>
      )}
      {components(dish, count).map(({ key, grams }) => (
        <View style={s.row} key={key}>
          <Label style={s.flex}>{names[key]}</Label>
          <Label variant="label">
            {fmt(grams)} {t("g")}
          </Label>
        </View>
      ))}
      <Label variant="caption">
        {t("allergens")} · {recipe.allergens}
      </Label>
      <Label variant="caption">
        {t("utensils")} · {recipe.tools}
      </Label>
      <Label variant="label" style={s.lime}>
        {t("method")}
      </Label>
      {recipe.steps.map((item, n) => (
        <Label key={n}>
          {n + 1}. {item}
        </Label>
      ))}
      <Label variant="label" style={s.lime}>
        {t("tipTitle")}
      </Label>
      <Label>{recipe.tip}</Label>
      <Label variant="caption">{t("swapNote")}</Label>
      <Label variant="caption">{t("nutritionSource")}</Label>
      <Button title={t("close")} selected={false} onPress={close} />
    </View>
  );
}
export function Catalog({
  pick,
  cancel,
  planning = false,
}: {
  pick: PickDish;
  cancel?: () => void;
  planning?: boolean;
}) {
  const { names } = useCatalog();
  const { t, calories } = useDiaryLabels();
  const db = useSQLiteContext();
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));
  const ids = diary(db).favorites();
  const [query, search] = useState("");
  const [filter, set] = useState<(typeof filters)[number]>("allFoods");
  const [onlyFav, favs] = useState(false);
  const [opened, open] = useState<Dish | null>(null);
  const activeFilters = [
    filter === "allFoods" ? "" : t(filter),
    onlyFav ? t("favs") : "",
  ].filter(Boolean);
  function reset() {
    set("allFoods");
    favs(false);
  }
  if (opened)
    return (
      <Page key={opened.key} title={t(opened.key)} demo={false}>
        <Chip title={t("back")} onPress={() => open(null)} />
        <RecipeDetails
          dish={opened}
          planning={planning}
          pick={pick}
          close={() => open(null)}
        />
      </Page>
    );
  const list = recipeIdeas.filter(
    (d) =>
      (!onlyFav || ids.includes(d.id)) &&
      matches(d, filter, nutrients) &&
      recipeSearch(d, query, t(d.key), names),
  );
  return (
    <Page key="list" title={t("recipes")} demo={false}>
      {cancel && <Chip title={t("back")} onPress={cancel} />}
      <Field title={t("recipeSearch")} value={query} change={search} />
      <Disclosure
        title={
          t("recipeFilters") +
          (activeFilters.length ? " · " + activeFilters.length : "")
        }
        detail={activeFilters.join(" · ")}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {filters.map((k) => (
            <Chip
              key={k}
              title={t(k)}
              selected={filter === k}
              onPress={() => set(k)}
            />
          ))}
          <Chip
            title={"♥ " + t("favs")}
            selected={onlyFav}
            onPress={() => favs(!onlyFav)}
          />
        </View>
        {!!list.length && !!activeFilters.length && (
          <Button variant="text" title={t("resetFilters")} onPress={reset} />
        )}
      </Disclosure>
      {!!list.length && (
        <Label variant="caption">{t("recipeCount", { n: list.length })}</Label>
      )}
      {!list.length && (
        <>
          <EmptyState icon="🔎" text={t("noRecipes")} />
          <Button
            variant="secondary"
            title={t("resetFilters")}
            onPress={() => {
              search("");
              reset();
            }}
          />
        </>
      )}
      {list.map((d) => (
        <Tile
          key={d.id}
          icon={<DishPhoto dish={d} size={76} />}
          title={(ids.includes(d.id) ? "♥ " : "") + t(d.key)}
          detail={
            t("minutes", { n: d.minutes }) +
            " · ≈ " +
            calories(recipeFacts(d, nutrients).totals) +
            " " +
            t("perServing")
          }
          action={() => open(d)}
        />
      ))}
    </Page>
  );
}
