import { feedback, useReduced, animateLayout } from "./motion";
import { useState } from "react";
import { ScrollView, View, StyleSheet, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Bun, Label } from "./ui";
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
          <View style={s.row}>
            <Bun />
            <Label variant="badge" style={{ letterSpacing: 2 }}>
              {brand.name}
            </Label>
          </View>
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
export function Disclosure({
  title,
  detail,
  children,
  initial = false,
  action,
}: {
  title: string;
  detail?: string;
  children: ReactNode;
  initial?: boolean;
  action?: ReactNode;
}) {
  const reduced = useReduced();
  const [open, setOpen] = useState(initial);
  return (
    <View style={[s.card, { paddingVertical: space.sm }]}>
      <View style={s.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => {
            animateLayout(reduced);
            feedback();
            setOpen(!open);
          }}
          style={({ pressed }) => [
            s.row,
            { flex: 1, minHeight: 48 },
            pressed && s.fade,
          ]}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <Label variant="label">{title}</Label>
            {!!detail && <Label variant="caption">{detail}</Label>}
          </View>
          <View
            style={{
              width: 10,
              height: 10,
              marginHorizontal: 6,
              borderColor: colors.muted,
              borderRightWidth: 2,
              borderBottomWidth: 2,
              transform: [{ rotate: open ? "225deg" : "45deg" }],
            }}
          />
        </Pressable>
        {action}
      </View>
      {open && (
        <View
          style={{
            gap: space.sm,
            paddingVertical: space.sm,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: colors.track,
          }}
        >
          {children}
        </View>
      )}
    </View>
  );
}
export function Tile({
  icon,
  title,
  detail,
  action,
  checked,
}: {
  icon: string | React.ReactElement;
  title: string;
  detail: string;
  action?: () => void;
  checked?: boolean;
}) {
  return (
    <Pressable
      disabled={!action}
      accessibilityLabel={title + " · " + detail}
      accessibilityRole={
        action ? (checked === undefined ? "button" : "checkbox") : undefined
      }
      accessibilityState={{ checked }}
      onPress={action}
      style={({ pressed }) => [s.card, s.row, pressed && s.fade]}
    >
      {typeof icon === "string" ? (
        <Label accessible={false} variant="art">
          {icon}
        </Label>
      ) : (
        icon
      )}
      <View style={s.flex}>
        <Label variant="label">{title}</Label>
        <Label variant="caption">{detail}</Label>
      </View>
      {action && (
        <Label
          variant="label"
          style={checked === undefined ? undefined : s.lime}
        >
          {checked === undefined ? "›" : checked ? "✓" : "＋"}
        </Label>
      )}
    </Pressable>
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  outer: { alignItems: "center" },
  body: { maxWidth: size.maxWidth, width: "100%", gap: 12 },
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.track,
    borderRadius: size.radius,
    gap: space.sm,
  },
  hero: {
    backgroundColor: colors.primary,
    padding: 20,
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

export function EmptyState({ text, icon }: { text: string; icon: string }) {
  return (
    <View accessible accessibilityLabel={text} style={[s.card, s.row]}>
      <Label accessible={false} variant="art">
        {icon}
      </Label>
      <View style={s.flex}>
        <Label variant="caption">{text}</Label>
      </View>
    </View>
  );
}
