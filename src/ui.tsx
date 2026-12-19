import {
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
}: {
  title: string;
  onPress: () => void;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        selected !== false && styles.active,
        pressed && styles.pressed,
      ]}
    >
      <Label variant="label" style={selected !== false && styles.dark}>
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
    backgroundColor: colors.surface,
    borderRadius: size.radius,
    minHeight: size.touch,
    padding: space.md,
    alignItems: "center",
    justifyContent: "center",
  },
  active: { backgroundColor: colors.primary },
  dark: { color: colors.background },
  pressed: { opacity: 0.75 },
});
