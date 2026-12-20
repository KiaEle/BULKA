import { useEffect, useState } from "react";
import { View, TextInput, Alert, Switch } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Label, Screen } from "../ui";
import { s } from "../dashboard";
import { brand } from "../brand";
import { colors, typography, size, space } from "../theme";
import {
  activities,
  draft,
  goals,
  modes,
  validate,
  type Draft,
} from "../profile/model";
import { useProfile } from "../profile/context";
import { Summary } from "../profile/Summary";
import { languages } from "../i18n";

const steps = [
  "welcome",
  "about",
  "aim",
  "measure",
  "rhythm",
  "tone",
  "check",
] as const;
const samples = {
  silent: "quiet",
  calm: "friendly",
  coach: "direct",
  rage: "bold",
} as const;
export default function Setup() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile, save, hasHistory } = useProfile();
  const [page, setPage] = useState(profile ? 1 : 0);
  const [data, setData] = useState(() => draft(profile));
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (finished && profile) {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    }
  }, [finished, profile, router]);
  const step = steps[page];
  const result = validate(data, profile);
  const metric = data.units === "metric";
  function update(change: Partial<Draft>) {
    setData((prev) => ({ ...prev, ...change }));
  }
  function changeUnits(units: Draft["units"]) {
    if (units === data.units) return;
    const valid = validate({ ...data, goal: "regular", meals: "" }, profile);
    if (!valid.profile) return Alert.alert(t("switchError"));
    const { height, weight, target } = draft({ ...valid.profile, units });
    update({ units, height, weight, target });
  }
  function field(
    key: "nickname" | "age" | "height" | "weight" | "target" | "meals",
    title: string,
  ) {
    return (
      <View style={s.card}>
        <Label variant="caption">{title}</Label>
        <TextInput
          accessibilityLabel={title}
          style={[
            typography.body,
            {
              minHeight: size.touch,
              backgroundColor: colors.background,
              paddingHorizontal: space.md,
              borderRadius: size.radius,
            },
          ]}
          selectionColor={colors.primary}
          keyboardAppearance="dark"
          autoCorrect={false}
          keyboardType={
            key === "nickname"
              ? "default"
              : key === "age" || key === "meals"
                ? "number-pad"
                : "decimal-pad"
          }
          maxLength={key === "nickname" ? 40 : 12}
          value={data[key]}
          onChangeText={(value) => update({ [key]: value })}
        />
      </View>
    );
  }
  function advance() {
    if (page > 0 && result.error) {
      const at =
        result.error === "ageError" ? 1 : result.error === "mealError" ? 4 : 3;
      if (page >= at) {
        Alert.alert(t(result.error));
        setPage(at);
        return;
      }
    }
    if (page < steps.length - 1) {
      setPage(page + 1);
      return;
    }
    if (result.profile && !finished) {
      try {
        save(result.profile);
        setFinished(true);
      } catch {
        Alert.alert(t("saveError"));
      }
    }
  }
  return (
    <Screen key={step}>
      {page === 0 ? (
        <>
          <Label variant="brand" numberOfLines={1} adjustsFontSizeToFit>
            {brand.name}
          </Label>
          <Label variant="slogan">{brand.slogan}</Label>
        </>
      ) : (
        <>
          <Label variant="badge">
            {t("step", { n: page, total: steps.length - 1 })}
          </Label>
          <View style={s.track}>
            <View
              style={[
                s.fill,
                {
                  backgroundColor: colors.primary,
                  width: `${(page / (steps.length - 1)) * 100}%`,
                },
              ]}
            />
          </View>
        </>
      )}
      <Label variant="heading" accessibilityRole="header">
        {t(step)}
      </Label>
      {step === "welcome" && (
        <>
          <Label>{t("intro")}</Label>
          <Label variant="caption">{t("privacy")}</Label>
          <Button
            selected={false}
            title={i18n.language === "ru" ? languages.en : languages.ru}
            onPress={() =>
              void i18n.changeLanguage(i18n.language === "ru" ? "en" : "ru")
            }
          />
        </>
      )}
      {step === "about" && (
        <>
          {field("nickname", t("nickname"))}
          {field("age", t("age"))}
          <Label variant="caption">{t("privacy")}</Label>
        </>
      )}
      {step === "aim" && (
        <>
          {goals.map((goal) => (
            <Button
              key={goal}
              title={t(goal)}
              selected={data.goal === goal}
              onPress={() => update({ goal })}
            />
          ))}
          <Label variant="label">{t("activity")}</Label>
          {[...activities, null].map((activity) => (
            <Button
              key={activity ?? "later"}
              title={t(activity ?? "later")}
              selected={data.activity === activity}
              onPress={() => update({ activity })}
            />
          ))}
        </>
      )}
      {step === "measure" && (
        <>
          <Label variant="caption">{t("measureInfo")}</Label>
          {(["metric", "imperial"] as const).map((u) => (
            <Button
              key={u}
              selected={data.units === u}
              title={t(u)}
              onPress={() => changeUnits(u)}
            />
          ))}
          {field("height", t("height") + " · " + t(metric ? "cm" : "inch"))}
          {hasHistory ? (
            <Label variant="caption">
              {t("weightFromLog")} · {data.weight} {t(metric ? "kg" : "lb")}
            </Label>
          ) : (
            field("weight", t("weight") + " · " + t(metric ? "kg" : "lb"))
          )}
          {field("target", t("desired") + " · " + t(metric ? "kg" : "lb"))}
        </>
      )}
      {step === "rhythm" && (
        <>
          <Label>{t("rhythmHint")}</Label>
          <Button
            selected={data.meals === ""}
            title={t("free")}
            onPress={() => update({ meals: "" })}
          />
          <View style={s.row}>
            {["3", "4", "5", "6"].map((meals) => (
              <View key={meals} style={s.flex}>
                <Button
                  title={meals}
                  selected={data.meals === meals}
                  onPress={() => update({ meals })}
                />
              </View>
            ))}
          </View>
          {field("meals", t("count"))}
        </>
      )}
      {step === "tone" && (
        <>
          <Label variant="caption">{t("toneHint")}</Label>
          {modes.map((mode) => (
            <View style={s.card} key={mode}>
              <Label>{t(samples[mode])}</Label>
              <Button
                title={t(mode)}
                selected={data.mode === mode}
                onPress={() =>
                  update({ mode, rough: mode === "rage" && data.rough })
                }
              />
            </View>
          ))}
          {data.mode === "rage" && (
            <View style={s.card}>
              <Label>{t("rough")}</Label>
              <Switch
                accessibilityLabel={t("rough")}
                value={data.rough}
                onValueChange={(rough) => update({ rough })}
              />
              {data.rough && <Label>{t("roughSample")}</Label>}
            </View>
          )}
        </>
      )}
      {step === "check" && result.profile && <Summary data={result.profile} />}
      <Button
        title={t(
          page === 0 ? "start" : step === "check" ? "finish" : "nextStep",
        )}
        onPress={advance}
      />
      {page > (profile ? 1 : 0) && (
        <Button
          selected={false}
          title={t("back")}
          onPress={() => setPage(page - 1)}
        />
      )}
      {profile && (
        <Button
          selected={false}
          title={t("cancel")}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        />
      )}
    </Screen>
  );
}
