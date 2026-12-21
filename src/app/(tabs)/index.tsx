import { DishPhoto } from "../../KitchenArt";
import { Fill, compactLayout } from "../../motion";
import { MotivationCard } from "../../motivation-ui";
import { scenario } from "../../motivation";
import { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSQLiteContext } from "expo-sqlite";
import { Disclosure, Page, Tile, s } from "../../dashboard";
import { Label, Button } from "../../ui";
import { colors } from "../../theme";
import { useProfile } from "../../profile/context";
import { factors } from "../../profile/model";
import { Chip, useDiaryLabels } from "../../diaryUI";
import { barWidth, dailySummary, diary } from "../../db/diary";
import { storage } from "../../db/storage";
import { useToday } from "../../useToday";
import { RecipeDetails, type Selection } from "../../RecipeDetails";
import { dailyDish, recipeIdeas, type Dish } from "../../catalog";
import { EntryEditor } from "../../EntryEditor";

export default function Home() {
  const { t, i18n } = useTranslation();
  const { fmt, mealName, calories } = useDiaryLabels();
  const { profile } = useProfile();
  const router = useRouter();
  const db = useSQLiteContext();
  const day = useToday(true);
  const [editor, setEditor] = useState<{
    day: string;
    meal: string;
    selection?: Selection;
  } | null>(null);
  const [recipe, showRecipe] = useState<Dish | null>(null);
  const [dismissed, dismiss] = useState("");
  const { width, fontScale } = useWindowDimensions();
  if (!profile) return null;
  if (editor)
    return (
      <EntryEditor
        {...editor}
        close={(destination) => {
          if (destination) showRecipe(null);
          setEditor(null);
        }}
      />
    );
  const entries = diary(db).entries(day);
  const saved = storage(db).nutrition();
  const { total, target, balance, percent, groups } = dailySummary(
    entries,
    saved,
  );
  const now = new Date();
  const upcoming = diary(db).next(day, now.toTimeString().slice(0, 5));
  const event = scenario(balance, entries.length, day, now, upcoming);
  const nextDish = recipeIdeas.find((d) => d.key === upcoming?.dish);
  const hour = now.getHours();
  const meal =
    hour < 11
      ? "breakfast"
      : hour < 15
        ? "lunch"
        : hour < 18
          ? "snack"
          : "dinner";
  const date = now.toLocaleDateString(i18n.language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const idea = dailyDish(day, meal);
  const weight = (n: number) =>
    fmt(n / factors(profile.units).weight) +
    " " +
    t(profile.units === "metric" ? "kg" : "lb");
  const { nickname, weight: current, target: desired, mode } = profile;
  if (recipe)
    return (
      <Page key={recipe.key} demo={false} title={t(recipe.key)}>
        <Chip title={t("back")} onPress={() => showRecipe(null)} />
        <RecipeDetails
          dish={recipe}
          close={() => showRecipe(null)}
          pick={(selection) => setEditor({ meal, day, selection })}
        />
      </Page>
    );
  const visible = mode !== "silent" && dismissed !== day;
  return (
    <Page demo={false} title={nickname ? t("hi", { nickname }) : t("greeting")}>
      <Label variant="caption">{date}</Label>
      <View style={s.hero}>
        <View style={[s.row, s.wrap]}>
          <Label variant="label" style={s.ink}>
            {t("today")}
          </Label>
          {percent !== null && (
            <Label variant="label" style={s.ink}>
              {percent}%
            </Label>
          )}
        </View>
        <Label variant="stat">
          {fmt(total.kcal)}{" "}
          <Label style={s.ink}>
            {target ? "/ " + fmt(target.kcal) + " " : ""}
            {t("kcal")}
          </Label>
        </Label>
        {target && balance !== null ? (
          <>
            <View style={[s.track, { backgroundColor: colors.limeTrack }]}>
              <Fill
                width={barWidth(total.kcal, target.kcal)}
                color={colors.ink}
                label={t("kcal")}
              />
            </View>
            <Label variant="label" style={s.ink}>
              {balance === 0
                ? t("goalMet")
                : t(balance < 0 ? "aboveGoal" : "remainingGoal") +
                  " · " +
                  fmt(Math.abs(balance)) +
                  " " +
                  t("kcal")}
            </Label>
          </>
        ) : (
          <Label style={s.ink}>
            {t(saved?.stale ? "reviewPlan" : "noPlan")}
          </Label>
        )}
      </View>
      <View style={[s.card, !compactLayout(width, fontScale) && s.row]}>
        {(
          [
            ["protein", "p", colors.primary],
            ["fat", "f", colors.pink],
            ["carbs", "c", colors.blue],
          ] as const
        ).map(([key, title, color]) => (
          <View
            key={key}
            style={!compactLayout(width, fontScale) ? s.flex : { gap: 6 }}
          >
            <Label variant="caption">{t(title)}</Label>
            <Label variant="label">
              {fmt(total[key])} {t("g")}
            </Label>
            {target && (
              <>
                <View style={s.track}>
                  <Fill
                    width={barWidth(total[key], target[key])}
                    color={color}
                    label={t(title)}
                  />
                </View>
                <Label variant="caption">
                  / {fmt(target[key])} {t("g")}
                </Label>
              </>
            )}
          </View>
        ))}
      </View>
      <Button title={t("addEntry")} onPress={() => setEditor({ meal, day })} />
      {visible && (
        <MotivationCard
          key={[
            day,
            mode,
            event,
            event === "soon" ? upcoming?.id + "-" + upcoming?.dish : idea.key,
          ].join("-")}
          initial={event === "soon" && nextDish ? nextDish : idea}
          servings={event === "soon" && nextDish ? upcoming?.servings : 1}
          accept={(dish) => {
            if (event === "soon" && upcoming && dish.key === upcoming.dish) {
              router.push({
                pathname: "/planner",
                params: { day, cookId: String(upcoming.id) },
              });
              return;
            }
            showRecipe(dish);
          }}
          dismiss={() => dismiss(day)}
          tone={profile}
          event={event}
        />
      )}
      <Tile
        icon={nextDish ? <DishPhoto dish={nextDish} size={64} /> : "📅"}
        title={nextDish ? t(nextDish.key) : t("planner")}
        detail={
          upcoming
            ? t("nextMeal") +
              " · " +
              (upcoming.day === day
                ? t("today")
                : new Date(upcoming.day + "T12:00:00").toLocaleDateString(
                    i18n.language,
                  )) +
              " " +
              upcoming.time
            : t("planDish")
        }
        action={() =>
          router.push({
            pathname: "/planner",
            params: { day: upcoming?.day ?? day },
          })
        }
      />
      <View style={[s.row, s.wrap]}>
        <Chip
          title={t("recipes")}
          onPress={() => router.navigate("/recipes")}
        />
        <Chip title={t("diary")} onPress={() => router.navigate("/food")} />
        <Chip
          title={t("nutrition")}
          onPress={() => router.push("/nutrition")}
        />
      </View>
      <Disclosure
        title={
          t("loggedMeals") +
          " · " +
          groups.length +
          (profile.meals ? " / " + profile.meals : "")
        }
      >
        {!groups.length && <Label variant="caption">{t("emptyDay")}</Label>}
        {groups.map((group) => (
          <View key={group.name} style={s.row}>
            <View style={s.flex}>
              <Label>{mealName(group.name)}</Label>
              <Label variant="caption" numberOfLines={2}>
                {group.items.map((item) => item.name).join(", ")}
              </Label>
            </View>
            <Label variant="caption">{calories(group.total)}</Label>
            <Chip
              title="＋"
              label={t("addEntry") + " · " + mealName(group.name)}
              onPress={() => setEditor({ meal: group.name, day })}
            />
          </View>
        ))}
      </Disclosure>
      <Tile
        icon="⚖️"
        title={
          current === null
            ? t("addWeight")
            : t("weight") + " · " + weight(current)
        }
        detail={
          desired === null
            ? t("logWeight")
            : t("desired") +
              " · " +
              weight(desired) +
              (current === null
                ? ""
                : "\n" +
                  t("gapWeight") +
                  " · " +
                  weight(Math.abs(desired - current)))
        }
        action={() => router.navigate("/progress")}
      />
      {!visible && mode === "silent" && (
        <>
          <Label variant="label">{t("dailyIdea")}</Label>
          <Tile
            icon={<DishPhoto dish={idea} />}
            title={t(idea.key)}
            detail={t("minutes", { n: idea.minutes })}
            action={() => showRecipe(idea)}
          />
        </>
      )}
    </Page>
  );
}
