import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, AccessibilityInfo, LayoutAnimation } from "react-native";
import * as Haptics from "expo-haptics";
const Reduced = createContext(true);
export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, set] = useState(true);
  useEffect(() => {
    let active = true;
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (v) => {
        active = false;
        set(v);
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return <Reduced.Provider value={reduced}>{children}</Reduced.Provider>;
}
export const useReduced = () => useContext(Reduced);
export function feedback() {
  void Haptics.selectionAsync().catch(() => {});
}
export function animateLayout(reduced: boolean) {
  if (!reduced)
    LayoutAnimation.configureNext({
      duration: 210,
      create: { type: "easeInEaseOut", property: "opacity" },
      update: { type: "easeInEaseOut" },
      delete: { type: "easeInEaseOut", property: "opacity" },
    });
}
export function Entrance({ children }: { children: ReactNode }) {
  const reduced = useReduced();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      value.setValue(1);
      return;
    }
    const animation = Animated.spring(value, {
      toValue: 1,
      speed: 18,
      bounciness: 8,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduced, value]);
  return (
    <Animated.View
      style={
        reduced
          ? undefined
          : {
              transform: [
                {
                  rotate: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["-14deg", "0deg"],
                  }),
                },
                {
                  scale: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.78, 1],
                  }),
                },
              ],
            }
      }
    >
      {children}
    </Animated.View>
  );
}
export function Fill({
  width,
  color,
  label,
}: {
  width: `${number}%`;
  color: string;
  label: string;
}) {
  const reduced = useReduced();
  const percent = parseFloat(width);
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      value.setValue(percent);
      return;
    }
    const a = Animated.timing(value, {
      toValue: percent,
      duration: 380,
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [reduced, percent, value]);
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      style={{
        height: "100%",
        borderRadius: 8,
        backgroundColor: color,
        width: reduced
          ? width
          : value.interpolate({
              inputRange: [0, 100],
              outputRange: ["0%", "100%"],
            }),
      }}
    />
  );
}

export { compactLayout } from "./layoutRules";
