export const colors = {
  limeTrack: "#A7D600",
  track: "#39393E",
  muted: "#B8B8BF",
  ink: "#131A00",
  pink: "#FFA696",
  blue: "#93CBFF",
  background: "#101010",
  surface: "#1C1C1E",
  primary: "#C6FF00",
  text: "#FFFFFF",
  secondary: "#8E8E93",
  success: "#30D158",
  warning: "#FF9F0A",
  error: "#FF453A",
} as const;
export const space = { sm: 8, md: 16, lg: 24, xl: 40 };
export const size = { touch: 56, radius: 16, maxWidth: 520 };
export const typography = {
  caption: { fontSize: 14, fontWeight: "600", color: colors.muted },
  stat: {
    fontSize: 46,
    fontWeight: "900",
    letterSpacing: -2,
    color: colors.ink,
  },
  badge: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.primary,
  },
  art: { fontSize: 42 },
  brand: {
    fontSize: 56,
    fontWeight: "900",
    letterSpacing: -2,
    color: colors.primary,
  },
  slogan: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.text,
  },
  heading: { fontSize: 32, fontWeight: "800", color: colors.text },
  body: { fontSize: 18, fontWeight: "400", color: colors.text },
  label: { fontSize: 17, fontWeight: "700", color: colors.text },
} as const;
