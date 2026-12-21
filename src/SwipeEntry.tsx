import { feedback, useReduced } from "./motion";
import { useEffect, useRef, type ReactNode } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  View,
  StyleSheet,
} from "react-native";
import { useTranslation } from "react-i18next";
import { Label } from "./ui";
import { colors, size } from "./theme";
const width = 74;
export function SwipeEntry({
  children,
  open,
  toggle,
  remove,
  name,
}: {
  children: ReactNode;
  open: boolean;
  toggle: (next: boolean) => void;
  remove: () => void;
  name: string;
}) {
  const { t } = useTranslation();
  const reduced = useReduced();
  const offset = useRef(new Animated.Value(0)).current;
  function settle(next: boolean) {
    if (reduced) {
      offset.setValue(next ? -width : 0);
      return;
    }
    Animated.spring(offset, {
      toValue: next ? -width : 0,
      useNativeDriver: false,
      overshootClamping: true,
      speed: 30,
    }).start();
  }
  useEffect(() => {
    settle(open);
  }, [open, offset, reduced]);
  const gestures = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      Math.abs(g.dx) > 10 &&
      Math.abs(g.dx) > Math.abs(g.dy) * 1.6 &&
      (open || g.dx < 0),
    onPanResponderGrant: () => offset.stopAnimation(),
    onPanResponderMove: (_, g) =>
      offset.setValue(
        Math.max(-width, Math.min(0, (open ? -width : 0) + g.dx)),
      ),
    onPanResponderRelease: (_, g) => {
      const next = open ? g.dx < 26 : g.dx < -30;
      if (next && !open) feedback();
      settle(next);
      toggle(next);
    },
    onPanResponderTerminate: () => settle(open),
  });
  return (
    <View style={styles.clip}>
      <Pressable
        disabled={!open}
        accessible={open}
        accessibilityRole="button"
        accessibilityLabel={t("deleteEntry") + " · " + name}
        onPress={remove}
        style={styles.trash}
      >
        <Label style={{ fontSize: 24 }}>🗑️</Label>
      </Pressable>
      <Animated.View
        {...gestures.panHandlers}
        style={{
          backgroundColor: colors.surface,
          transform: [{ translateX: offset }],
        }}
      >
        <View
          accessibilityElementsHidden={open}
          pointerEvents={open ? "none" : "auto"}
        >
          {children}
        </View>
        {open && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("close")}
            onPress={() => toggle(false)}
            style={StyleSheet.absoluteFill}
          />
        )}
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  clip: { overflow: "hidden", borderRadius: size.radius },
  trash: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width,
    backgroundColor: "#AC263B",
    justifyContent: "center",
    alignItems: "center",
  },
});
