import { MotivationCard } from "../../motivation-ui";
import { scenario } from "../../motivation";
import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSQLiteContext } from "expo-sqlite";
import { Page, Tile, s } from "../../dashboard";
import { Label, Button } from "../../ui";
import { colors } from "../../theme";
import { useProfile } from "../../profile/context";
import { factors } from "../../profile/model";
import { Chip, useDiaryLabels } from "../../diaryUI";
import { barWidth, dailySummary, diary } from "../../db/diary";
import { storage } from "../../db/storage";
import { useToday } from "../../useToday";
import { RecipeDetails, type Selection } from "../../RecipeDetails";
import { recipeIdeas } from "../../catalog";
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
  const [expanded, expand] = useState(false);
  if (!profile) return null;
  if (editor) return <EntryEditor {...editor} close={() => setEditor(null)} />;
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
  const idea = recipeIdeas[now.getDate() % recipeIdeas.length];
  const weight = (n: number) =>
    fmt(n / factors(profile.units).weight) +
    " " +
    t(profile.units === "metric" ? "kg" : "lb");
  const { nickname, weight: current, target: desired, mode } = profile;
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
              <View
                style={[
                  s.fill,
                  {
                    width: barWidth(total.kcal, target.kcal),
                    backgroundColor: colors.ink,
                  },
                ]}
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
      <View style={[s.card, s.row]}>
        {(
          [
            ["protein", "p", colors.primary],
            ["fat", "f", colors.pink],
            ["carbs", "c", colors.blue],
          ] as const
        ).map(([key, title, color]) => (
          <View key={key} style={s.flex}>
            <Label variant="caption">{t(title)}</Label>
            <Label variant="label">
              {fmt(total[key])} {t("g")}
            </Label>
            {target && (
              <>
                <View style={s.track}>
                  <View
                    style={[
                      s.fill,
                      {
                        width: barWidth(total[key], target[key]),
                        backgroundColor: color,
                      },
                    ]}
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
      <Tile
        icon={nextDish?.icon ?? "📅"}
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
        <Chip title={t("diary")} onPress={() => router.navigate("/food")} />
        <Chip
          title={t("nutrition")}
          onPress={() => router.push("/nutrition")}
        />
      </View>
      <View style={s.card}>
        <View style={[s.row, s.wrap]}>
          <Label variant="label">{t("loggedMeals")}</Label>
          <Label variant="badge">
            {groups.length}
            {profile.meals ? " / " + profile.meals : ""}
          </Label>
        </View>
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
      </View>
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
      {mode !== "silent" && (
        <MotivationCard
          key={[day, mode, profile.rough, event].join("-")}
          tone={profile}
          event={event}
        />
      )}
      <Label variant="label">{t("dailyIdea")}</Label>
      <Tile
        icon={idea.icon}
        title={t(idea.key)}
        detail={t("minutes", { n: idea.minutes })}
        action={() => expand(!expanded)}
      />
      {expanded && (
        <RecipeDetails
          key={idea.key}
          dish={idea}
          pick={(selection) => setEditor({ meal, day, selection })}
          close={() => expand(false)}
        />
      )}
    </Page>
  );
}
