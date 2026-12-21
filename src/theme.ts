export const colors = {
  limeTrack: "#C44529",
  track: "#51313A",
  muted: "#E2BBBB",
  ink: "#280D13",
  pink: "#FFC266",
  blue: "#93CBFF",
  background: "#150C11",
  surface: "#28171F",
  primary: "#FF7950",
  text: "#FFF2DF",
  secondary: "#C39D9B",
  success: "#30D158",
  warning: "#FF9F0A",
  error: "#FF6871",
} as const;
export const space = { sm: 8, md: 16, lg: 24, xl: 40 };
export const size = { touch: 50, radius: 19, maxWidth: 520 };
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
  art: { fontSize: 32 },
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
  heading: {
    fontSize: 29,
    letterSpacing: -0.6,
    fontWeight: "800",
    color: colors.text,
  },
  body: { fontSize: 17, fontWeight: "400", color: colors.text },
  label: { fontSize: 16, fontWeight: "600", color: colors.text },
} as const;
