import { Devil, DishPhoto } from "./KitchenArt";
import nutrients from "./nutrients.json";
import { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { s } from "./dashboard";
import { Button, Label } from "./ui";
import { Entrance, feedback, animateLayout, useReduced } from "./motion";
import { recipeIdeas, recipeFacts, type Dish } from "./catalog";
import { draw, phrases, type Tone, type Scenario } from "./motivation";
import ru from "./i18n/motivation.ru.json";
import en from "./i18n/motivation.en.json";

export function TonePicker({
  value,
  onChange,
}: {
  value: Tone;
  onChange: (v: Tone) => void;
}) {
  const { t, i18n } = useTranslation();
  const pool = i18n.language === "ru" ? ru.meal : en.meal;
  const [index, set] = useState(0);
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.flex}>
          <Label variant="label">{t("offer")}</Label>
        </View>
        <Switch
          accessibilityLabel={t("offer")}
          value={value.mode !== "silent"}
          onValueChange={(on) =>
            onChange({ mode: on ? "calm" : "silent", rough: false })
          }
        />
      </View>
      <Label variant="caption">{t("toneHint")}</Label>
      <View style={s.row}>
        <Entrance key={index}>
          <Devil mood={index % 2 ? "hungry" : "wink"} />
        </Entrance>
        <View style={s.flex}>
          <Label accessibilityLiveRegion="polite">{pool[index]}</Label>
        </View>
      </View>
      <Button
        variant="text"
        title={t("moreExamples")}
        onPress={() => {
          feedback();
          set(draw(pool.length, index));
        }}
      />
    </View>
  );
}

export function MotivationCard({
  tone,
  event,
  initial,
  servings = 1,
  accept,
  dismiss,
}: {
  tone: Tone;
  event: Scenario;
  initial: Dish;
  servings?: number;
  accept: (d: Dish) => void;
  dismiss: () => void;
}) {
  const { t, i18n } = useTranslation();
  const reduced = useReduced();
  const [dish, choose] = useState(initial);
  const [changed, change] = useState(false);
  const lib = i18n.language === "ru" ? ru : en;
  const pool = phrases(
    lib,
    tone,
    changed && event === "soon" ? "start" : event,
  );
  const [index, set] = useState(() => draw(pool.length));
  const count = event === "soon" && dish.key === initial.key ? servings : 1;
  const done = event === "complete";
  if (!pool.length) return null;
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Entrance key={dish.key + "-" + event}>
          <Devil
            mood={
              done
                ? "joy"
                : changed
                  ? "wink"
                  : event === "evening"
                    ? "sleep"
                    : "hungry"
            }
          />
        </Entrance>
        <View style={s.flex}>
          <Label variant="badge">{t(done ? "dealDone" : "devil")}</Label>
          <Label accessibilityLiveRegion="polite">{pool[index]}</Label>
        </View>
      </View>
      {!done && (
        <>
          <View style={s.row}>
            <DishPhoto dish={dish} size={88} />
            <View style={s.flex}>
              <Label variant="label">{t(dish.key)}</Label>
              <Label variant="caption">
                {t("minutes", { n: dish.minutes })} · ≈{" "}
                {Math.round(recipeFacts(dish, nutrients, count).totals.kcal)}{" "}
                {t("kcal")}
              </Label>
              {count !== 1 && (
                <Label variant="caption">
                  {t("servings")} · {count.toLocaleString(i18n.language)}
                </Label>
              )}
            </View>
          </View>
          <Button
            title={t("acceptDeal")}
            onPress={() => {
              feedback();
              accept(dish);
            }}
          />
          <View style={[s.row, s.wrap]}>
            <Button
              variant="text"
              title={t("counterDeal")}
              onPress={() => {
                feedback();
                animateLayout(reduced);
                choose(
                  recipeIdeas[
                    draw(recipeIdeas.length, recipeIdeas.indexOf(dish))
                  ],
                );
                set(
                  event === "soon" && !changed
                    ? draw(lib.start.length)
                    : draw(pool.length, index),
                );
                change(true);
              }}
            />
            <Button
              variant="text"
              title={t("dismissDeal")}
              onPress={() => {
                animateLayout(reduced);
                dismiss();
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}
