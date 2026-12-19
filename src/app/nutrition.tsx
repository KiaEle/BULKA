import { useState } from "react";
import { Alert, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { storage } from "../db/storage";
import { calculate, estimate, type Equation } from "../nutrition";
import { useProfile } from "../profile/context";
import { Label, Button, Screen } from "../ui";
import { s } from "../dashboard";
import { colors, space, size, typography } from "../theme";
function integer(value: string) {
  return /^\d+$/.test(value) ? Number(value) : NaN;
}
export default function Nutrition() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const [saved, setSaved] = useState(() => storage(db).nutrition());
  const [eq, setEq] = useState<Equation | null>(saved?.equation ?? null);
  const [manual, setManual] = useState(saved?.manual ?? false);
  const [energy, setEnergy] = useState(saved?.manual ? String(saved.kcal) : "");
  const [protein, setProtein] = useState(String(saved?.proteinPct ?? 20));
  const [fat, setFat] = useState(String(saved?.fatPct ?? 30));
  if (!profile) return null;
  const base = estimate(profile, eq);
  const { plan, error } = calculate(
    profile,
    eq,
    manual ? integer(energy) : null,
    integer(protein),
    integer(fat),
  );
  function field(title: string, value: string, set: (v: string) => void) {
    return (
      <View style={s.card}>
        <Label variant="caption">{title}</Label>
        <TextInput
          accessibilityLabel={title}
          keyboardAppearance="dark"
          keyboardType="number-pad"
          value={value}
          onChangeText={set}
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
        />
      </View>
    );
  }
  function save() {
    if (!plan) return;
    try {
      storage(db).saveNutrition(plan);
      setSaved({ ...plan, stale: false });
      Alert.alert(t("planSaved"));
    } catch {
      Alert.alert(t("saveError"));
    }
  }
  const unit = t("kcal");
  const min = Math.max(1500, base.maintenance ?? 0),
    max = Math.min(4500, (base.maintenance ?? 0) + 500);
  return (
    <Screen>
      <Button
        title={t("back")}
        selected={false}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/profile")
        }
      />
      <Label variant="heading" accessibilityRole="header">
        {t("nutrition")}
      </Label>
      {saved && (
        <View style={s.card}>
          <Label variant="label">
            {saved.stale ? t("reviewPlan") : t("savedPlan")}
          </Label>
          {!saved.stale && (
            <Label style={s.lime}>
              {saved.kcal} {unit} · {t("p")} {saved.protein} {t("g")} · {t("f")}{" "}
              {saved.fat} {t("g")} · {t("c")} {saved.carbs} {t("g")}
            </Label>
          )}
        </View>
      )}
      <Label variant="caption">{t("limits")}</Label>
      <Label variant="label">{t("equation")}</Label>
      <Label variant="caption">{t("whySex")}</Label>
      <View style={s.row}>
        {(["male", "female"] as const).map((key) => (
          <View style={s.flex} key={key}>
            <Button
              title={t(key)}
              selected={eq === key}
              onPress={() => setEq(key)}
            />
          </View>
        ))}
      </View>
      <Button
        title={t("noEquation")}
        selected={!eq}
        onPress={() => {
          setEq(null);
          setManual(true);
        }}
      />
      {base.error ? (
        <Label variant="caption">{t(base.error)}</Label>
      ) : (
        <View style={s.card}>
          <Label>
            {t("maintenance")} ≈ {base.maintenance} {unit}
          </Label>
          {!manual && base.surplus > 0 && (
            <Label>
              {t("extra")} +{base.surplus} {unit}
            </Label>
          )}
          <Label variant="caption">
            {t(profile.goal)} · {profile.activity && t(profile.activity)}
          </Label>
        </View>
      )}
      <View style={s.row}>
        <View style={s.flex}>
          <Button
            title={t("automatic")}
            selected={!manual}
            onPress={() => setManual(false)}
          />
        </View>
        <View style={s.flex}>
          <Button
            title={t("manual")}
            selected={manual}
            onPress={() => {
              if (!energy && base.kcal) setEnergy(String(base.kcal));
              setManual(true);
            }}
          />
        </View>
      </View>
      {manual && (
        <>
          {base.error && <Label variant="caption">{t("manualHint")}</Label>}
          {field(t("daily") + " · " + unit, energy, setEnergy)}
        </>
      )}
      <Label variant="label">{t("split")}</Label>
      <Label variant="caption">{t("splitHint")}</Label>
      <View style={s.row}>
        <View style={s.flex}>{field(t("p") + " %", protein, setProtein)}</View>
        <View style={s.flex}>{field(t("f") + " %", fat, setFat)}</View>
      </View>
      {error && !(error === base.error && !manual) && (
        <Label style={{ color: colors.pink }}>
          {error === "surplusError"
            ? min > max
              ? t("outside")
              : t(error, { min, max })
            : t(error)}
        </Label>
      )}
      {plan && (
        <>
          <View style={s.hero}>
            <Label variant="label" style={s.ink}>
              {t("daily")}
            </Label>
            <Label variant="stat">
              {plan.kcal} <Label style={s.ink}>{unit}</Label>
            </Label>
            {(
              [
                ["p", plan.proteinPct, plan.protein],
                ["f", plan.fatPct, plan.fat],
                ["c", 100 - plan.proteinPct - plan.fatPct, plan.carbs],
              ] as const
            ).map(([key, pct, grams]) => (
              <Label key={key} style={s.ink}>
                {t(key)} · {pct}% · {grams} {t("g")}
              </Label>
            ))}
          </View>
          <Button title={t("savePlan")} onPress={save} />
        </>
      )}
      <Button
        title={t("resetPlan")}
        selected={false}
        onPress={() => {
          setManual(false);
          setEnergy("");
          setProtein("20");
          setFat("30");
        }}
      />
      <Label variant="caption">{t("estimateNote")}</Label>
    </Screen>
  );
}
