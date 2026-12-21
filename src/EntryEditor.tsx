import { DishPhoto } from "./KitchenArt";
import { useState, useRef } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Alert, View } from "react-native";
import { Page, s } from "./dashboard";
import { Label, Button } from "./ui";
import { Catalog, Portions, type Selection } from "./RecipeDetails";
import { recipeIdeas, snapshot } from "./catalog";
import nutrients from "./nutrients.json";
import { Chip, Field, useDiaryLabels } from "./diaryUI";
import {
  decimal,
  servingMass,
  dayKey,
  shift,
  diary,
  portion,
  validProduct,
  validPortion,
  kinds,
  type Entry,
  type Product,
} from "./db/diary";

export function EntryEditor({
  entry,
  selection,
  meal,
  day: initialDay,
  close,
}: {
  entry?: Entry;
  selection?: Selection;
  meal: string;
  day: string;
  close: (savedDay?: string) => void;
}) {
  const { t, fmt, calories, macros, mealName, date } = useDiaryLabels();
  const repo = diary(useSQLiteContext());
  const [day, setDay] = useState(initialDay);
  const [products, setProducts] = useState(() => repo.products());
  const [browse, setBrowse] = useState(false);
  const [dish, setDish] = useState<Product | null>(() =>
    selection
      ? snapshot(selection.dish, nutrients, t(selection.dish.key))
      : entry && servingMass(entry)
        ? entry
        : null,
  );
  const [count, setCount] = useState(
    selection?.count ??
      (entry && servingMass(entry) ? entry.grams / servingMass(entry) : 1),
  );
  const [kind, setKind] = useState(
    meal.startsWith("custom:") ? "customMeal" : meal,
  );
  const [custom, setCustom] = useState(
    meal.startsWith("custom:") ? mealName(meal) : "",
  );
  const [grams, setGrams] = useState(String(entry?.grams ?? 100));
  const [chosen, choose] = useState<number | null>(entry?.id ?? null);
  const [creating, create] = useState(products.length === 0);
  const [limit, more] = useState(20);
  const [query, search] = useState("");
  const [filter, setFilter] = useState<"allFoods" | "recentFoods" | "favs">(
    "allFoods",
  );
  const [draft, setDraft] = useState({
    name: "",
    kcal: "",
    protein: "",
    fat: "",
    carbs: "",
  });
  const done = useRef(false);
  const selected = products.find((p) => p.id === chosen);
  const product: Product | undefined =
    dish ??
    (creating
      ? {
          name: draft.name,
          kcal: decimal(draft.kcal),
          protein: decimal(draft.protein),
          fat: decimal(draft.fat),
          carbs: decimal(draft.carbs),
        }
      : selected);
  const recipe = dish
    ? recipeIdeas.find((r) => r.key === dish.source?.split(":")[1])
    : undefined;
  const g = dish ? count * servingMass(dish) : decimal(grams);
  const preview =
    product && validProduct(product) && validPortion(g)
      ? portion(product, g)
      : null;
  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === "favs"
        ? !!p.favorite
        : filter === "recentFoods"
          ? p.recent !== null
          : true),
  );
  function write(fn: () => void, destination = day) {
    if (done.current) return;
    try {
      fn();
      done.current = true;
      close(destination);
    } catch {
      Alert.alert(t("saveError"));
    }
  }
  function save() {
    if (kind === "customMeal" && !custom.trim())
      return Alert.alert(t("noMeal"));
    if (!product || !validProduct(product)) return Alert.alert(t("badProduct"));
    if (!validPortion(g)) return Alert.alert(t("portionError"));
    write(() =>
      repo.save(
        day,
        kind === "customMeal" ? "custom:" + custom.trim() : kind,
        dish ?? selected?.id ?? product,
        g,
        entry?.entryId,
      ),
    );
  }
  function remove() {
    if (entry)
      Alert.alert(t("deleteEntry"), t("confirmEntry"), [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("deleteEntry"),
          style: "destructive",
          onPress: () => write(() => repo.remove(entry.entryId), initialDay),
        },
      ]);
  }
  function favorite(id: number, flag: boolean) {
    try {
      repo.favorite(id, flag);
      setProducts(repo.products());
    } catch {
      Alert.alert(t("saveError"));
    }
  }
  if (browse)
    return (
      <Catalog
        cancel={() => setBrowse(false)}
        pick={({ dish: choice, count: n }) => {
          setDish(snapshot(choice, nutrients, t(choice.key)));
          setCount(n);
          choose(null);
          setBrowse(false);
        }}
      />
    );
  return (
    <Page demo={false} title={t(entry ? "editEntry" : "addEntry")}>
      <View style={[s.row, s.wrap]}>
        <Chip
          title="‹"
          label={t("previousDay")}
          onPress={() => setDay(shift(day, -1))}
        />
        <Label>{date(day)}</Label>
        {day < dayKey(new Date()) && (
          <Chip
            title="›"
            label={t("followingDay")}
            onPress={() => setDay(shift(day, 1))}
          />
        )}
        <Chip title={t("cancel")} onPress={() => close()} />
      </View>
      <Label variant="caption">{t("mealPrompt")}</Label>
      <View style={[s.row, s.wrap]}>
        {[...kinds, "customMeal" as const].map((k) => (
          <Chip
            key={k}
            title={t(k)}
            selected={kind === k}
            onPress={() => setKind(k)}
          />
        ))}
      </View>
      {kind === "customMeal" && (
        <Field title={t("mealTitle")} value={custom} change={setCustom} />
      )}
      <Chip
        title={t(dish ? "newDish" : "openDish")}
        onPress={() => setBrowse(true)}
      />
      {dish ? (
        <View style={s.card}>
          {recipe && <DishPhoto wide dish={recipe} />}
          <Label variant="label">{dish.name}</Label>
          <Portions count={count} change={setCount} />
          <Chip
            title={t("changeFood")}
            onPress={() => {
              setDish(null);
              choose(null);
              setGrams("100");
              create(!products.length);
            }}
          />
        </View>
      ) : selected ? (
        <View style={s.card}>
          <Label variant="label">{selected.name}</Label>
          <Label variant="caption">
            {calories(selected)} · {t("per100")}
          </Label>
          <Label variant="caption">{macros(selected)}</Label>
          <Chip
            title={t(selected.favorite ? "removeFav" : "addFav")}
            selected={!!selected.favorite}
            onPress={() => favorite(selected.id, !selected.favorite)}
          />
          <Chip
            title={t("changeFood")}
            onPress={() => {
              choose(null);
              search("");
              setFilter("allFoods");
            }}
          />
        </View>
      ) : creating ? (
        <View style={s.card}>
          <Label variant="label">{t("newProduct")}</Label>
          {products.length > 0 && (
            <Chip title={t("foodList")} onPress={() => create(false)} />
          )}
          <Label variant="caption">{t("labelInfo")}</Label>
          <Field
            title={t("foodName")}
            value={draft.name}
            change={(name) => setDraft({ ...draft, name })}
          />
          {(
            [
              ["kcal", "kcal"],
              ["protein", "p"],
              ["fat", "f"],
              ["carbs", "c"],
            ] as const
          ).map(([field, label]) => (
            <Field
              key={field}
              title={t(label) + (field === "kcal" ? "" : " · " + t("g"))}
              numeric
              value={draft[field]}
              change={(value) => setDraft({ ...draft, [field]: value })}
            />
          ))}
        </View>
      ) : (
        <>
          <Button title={t("newProduct")} onPress={() => create(true)} />
          <Field
            title={t("findFood")}
            value={query}
            change={(v) => {
              more(20);
              search(v);
            }}
          />
          <View style={[s.row, s.wrap]}>
            {(["allFoods", "recentFoods", "favs"] as const).map((k) => (
              <Chip
                key={k}
                title={t(k)}
                selected={filter === k}
                onPress={() => {
                  more(20);
                  setFilter(k);
                }}
              />
            ))}
          </View>
          {!filtered.length && <Label>{t("emptyFoods")}</Label>}
          {(filter === "recentFoods"
            ? filtered.slice(0, 10)
            : filtered.slice(0, limit)
          ).map((p) => (
            <View key={p.id} style={s.card}>
              <Label variant="label">{p.name}</Label>
              <Label variant="caption">
                {calories(p)} · {t("per100")}
              </Label>
              <View style={s.row}>
                <View style={s.flex}>
                  <Chip title={t("pickFood")} onPress={() => choose(p.id)} />
                </View>
                <Chip
                  title={p.favorite ? "★" : "☆"}
                  label={t(p.favorite ? "removeFav" : "addFav")}
                  selected={!!p.favorite}
                  onPress={() => favorite(p.id, !p.favorite)}
                />
              </View>
            </View>
          ))}
          {filter !== "recentFoods" && filtered.length > limit && (
            <Chip title={t("showMore")} onPress={() => more(limit + 20)} />
          )}
        </>
      )}
      {product && (
        <>
          {!dish && (
            <Field
              numeric
              title={t("portionG")}
              value={grams}
              change={setGrams}
            />
          )}
          {preview && (
            <View style={s.hero}>
              <Label variant="label" style={s.ink}>
                {dish
                  ? t("servings") + " · " + fmt(count)
                  : fmt(g) + " " + t("g")}{" "}
                · {calories(preview)}
              </Label>
              <Label style={s.ink}>{macros(preview)}</Label>
            </View>
          )}
          <Button title={t("saveEntry")} onPress={save} />
        </>
      )}
      {entry && (
        <Button title={t("deleteEntry")} selected={false} onPress={remove} />
      )}
    </Page>
  );
}
