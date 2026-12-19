import { ScrollView, View, StyleSheet, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Label } from "./ui";
import { colors, space, size } from "./theme";
import { brand } from "./brand";
export function Page({
  title,
  demo = true,
  children,
}: {
  title: string;
  demo?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      contentInsetAdjustmentBehavior="never"
      style={s.page}
      contentContainerStyle={[
        s.outer,
        {
          paddingTop: insets.top + space.md,
          paddingBottom: insets.bottom + size.touch + space.xl,
          paddingHorizontal: Math.max(space.md, insets.left, insets.right),
        },
      ]}
    >
      <View style={s.body}>
        <View style={s.row}>
          <Label variant="slogan">{brand.name}</Label>
          {demo && <Label variant="badge">{t("demo")}</Label>}
        </View>
        <Label accessibilityRole="header" variant="heading">
          {title}
        </Label>
        {children}
      </View>
    </ScrollView>
  );
}
export function Tile({
  icon,
  title,
  detail,
  action,
  checked,
}: {
  icon: string;
  title: string;
  detail: string;
  action?: () => void;
  checked?: boolean;
}) {
  return (
    <Pressable
      disabled={!action}
      accessibilityRole={
        action ? (checked === undefined ? "button" : "checkbox") : undefined
      }
      accessibilityState={{ checked }}
      onPress={action}
      style={({ pressed }) => [s.card, s.row, pressed && s.fade]}
    >
      <Label accessible={false} variant="art">
        {icon}
      </Label>
      <View style={s.flex}>
        <Label variant="label">{title}</Label>
        <Label variant="caption">{detail}</Label>
      </View>
      {action && (
        <Label variant="heading" style={s.lime}>
          {checked === undefined ? "›" : checked ? "✓" : "＋"}
        </Label>
      )}
    </Pressable>
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  outer: { alignItems: "center" },
  body: { maxWidth: size.maxWidth, width: "100%", gap: space.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  wrap: { flexWrap: "wrap" },
  flex: { flex: 1, gap: space.sm },
  card: {
    backgroundColor: colors.surface,
    padding: space.md,
    borderRadius: size.radius,
    gap: space.sm,
  },
  hero: {
    backgroundColor: colors.primary,
    padding: space.lg,
    borderRadius: space.lg,
    gap: space.sm,
  },
  ink: { color: colors.ink },
  lime: { color: colors.primary },
  fade: { opacity: 0.65 },
  track: {
    height: space.sm,
    borderRadius: space.sm,
    overflow: "hidden",
    backgroundColor: colors.track,
  },
  fill: { height: "100%", borderRadius: space.sm },
  bars: {
    height: 160,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: space.sm,
  },
  bar: { flex: 1, borderRadius: space.sm },
});
