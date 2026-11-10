import { TextStyle } from "react-native";

// Shared design tokens. Use these instead of hand picked numbers so every screen looks the same.
// The full rules live in DESIGN.md in the app root.

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24
};

export const radius = {
  /** Inputs, buttons, small tiles. */
  sm: 12,
  /** List groups, medium tiles. */
  md: 16,
  /** Cards. */
  lg: 20,
  /** Chips, pills, round buttons. */
  full: 999
};

export const typography = {
  /** Large title on tab start screens (Heute, Module, Einstellungen). */
  display: { fontSize: 28, fontWeight: "700", letterSpacing: -0.4, lineHeight: 34 },
  /** Title on sub screens and sheets. */
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  /** Card and section headings. */
  section: { fontSize: 17, fontWeight: "700", lineHeight: 22 },
  /** Default text, list row titles. */
  body: { fontSize: 15, fontWeight: "500", lineHeight: 20 },
  /** Secondary info, subtitles. */
  meta: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
  /** Small labels above groups, always uppercase. */
  overline: { fontSize: 12, fontWeight: "600", letterSpacing: 0.7, lineHeight: 16, textTransform: "uppercase" }
} satisfies Record<string, TextStyle>;

/** Size of every tappable round icon button. */
export const touchTarget = 44;
