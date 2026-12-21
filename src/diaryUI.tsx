import { View, TextInput, Pressable } from "react-native";
import { useTranslation } from "react-i18next";
import { feedback } from "./motion";
import { Label } from "./ui";
import { s } from "./dashboard";
import { colors, space, size, typography } from "./theme";
import { kinds, type Macros } from "./db/diary";
export function useDiaryLabels() {
  const { t, i18n } = useTranslation();
  const fmt = (n: number) =>
    n.toLocaleString(i18n.language, { maximumFractionDigits: 2 });
  const calories = (m: Macros) => fmt(m.kcal) + " " + t("kcal");
  const macros = (m: Macros) =>
    [
      t("p") + " " + fmt(m.protein),
      t("f") + " " + fmt(m.fat),
      t("c") + " " + fmt(m.carbs),
    ]
      .map((label) => label + " " + t("g"))
      .join(" · ");
  const mealName = (key: string) =>
    key.startsWith("custom:")
      ? key.slice(7)
      : t(kinds.find((k) => k === key) ?? "snack");
  const date = (key: string) =>
    new Date(key + "T12:00:00").toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return { t, fmt, calories, macros, mealName, date };
}
export function Chip({
  title,
  onPress,
  selected = false,
  label,
}: {
  title: string;
  onPress: () => void;
  selected?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ selected }}
      onPress={() => {
        if (selected) feedback();
        onPress();
      }}
      style={({ pressed }) => [
        {
          maxWidth: "100%",
          paddingHorizontal: 13,
          paddingVertical: space.sm,
          minHeight: 44,
          justifyContent: "center",
          borderRadius: 22,
          borderWidth: 1,
          borderColor: selected ? colors.primary : colors.track,
          backgroundColor: selected ? colors.primary : colors.surface,
        },
        pressed && s.fade,
      ]}
    >
      <Label
        variant="caption"
        style={[{ textAlign: "center" }, selected && s.ink]}
      >
        {title}
      </Label>
    </Pressable>
  );
}
export function Field({
  title,
  value,
  change,
  numeric = false,
  clock = false,
}: {
  title: string;
  value: string;
  change: (v: string) => void;
  numeric?: boolean;
  clock?: boolean;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <Label variant="caption">{title}</Label>
      <TextInput
        accessibilityLabel={title}
        value={value}
        selectTextOnFocus={clock}
        placeholder={clock ? "--:--" : undefined}
        placeholderTextColor={colors.secondary}
        onChangeText={(value) => {
          if (!clock) return change(value);
          const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
          change(
            digits.length > 2
              ? digits.slice(0, 2) + ":" + digits.slice(2)
              : digits,
          );
        }}
        maxLength={numeric ? 12 : 100}
        keyboardType={
          clock ? "number-pad" : numeric ? "decimal-pad" : "default"
        }
        keyboardAppearance="dark"
        selectionColor={colors.primary}
        style={[
          typography.body,
          {
            minHeight: size.touch,
            paddingHorizontal: space.md,
            borderRadius: size.radius,
            borderWidth: 1,
            borderColor: colors.track,
            backgroundColor: colors.surface,
          },
        ]}
      />
    </View>
  );
}
