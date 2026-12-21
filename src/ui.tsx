import bunIcon from "../assets/bun.png";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  StyleSheet,
  type TextProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ReactNode } from "react";
import { colors, space, size, typography } from "./theme";

export function Bun({ width = 32 }: { width?: number }) {
  return (
    <Image
      accessible={false}
      source={bunIcon}
      style={{ width, height: width }}
    />
  );
}
export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function Label({
  variant = "body",
  style,
  ...props
}: TextProps & { variant?: keyof typeof typography }) {
  return <Text {...props} style={[typography[variant], style]} />;
}
export function Button({
  title,
  onPress,
  selected,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  selected?: boolean;
  variant?: "primary" | "secondary" | "text";
}) {
  const active = variant === "primary" && selected !== false;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        active && styles.active,
        variant === "text" && styles.textButton,
        pressed && styles.pressed,
      ]}
    >
      <Label
        variant={variant === "text" ? "caption" : "label"}
        style={[
          styles.buttonLabel,
          active && styles.dark,
          variant === "text" && styles.link,
        ]}
      >
        {title}
      </Label>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: "center", padding: space.lg },
  body: {
    alignSelf: "center",
    width: "100%",
    maxWidth: size.maxWidth,
    gap: space.md,
  },
  button: {
    maxWidth: "100%",
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderRadius: size.radius,
    minHeight: size.touch,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  active: {
    backgroundColor: colors.primary,
    borderRadius: 28,
    borderBottomWidth: 3,
    borderBottomColor: "#BE3929",
  },
  buttonLabel: { textAlign: "center", maxWidth: "100%" },
  textButton: {
    backgroundColor: "transparent",
    minHeight: 44,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    alignSelf: "center",
  },
  link: { color: colors.primary },
  dark: { color: colors.background },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
