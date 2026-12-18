import { TextStyle } from "react-native";
import { fonts } from "./fonts";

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
  display: { fontSize: 28, fontFamily: fonts.bold, letterSpacing: -0.4, lineHeight: 34 },
  /** Title on sub screens and sheets. */
  title: { fontSize: 20, fontFamily: fonts.bold, lineHeight: 26 },
  /** Card and section headings. */
  section: { fontSize: 17, fontFamily: fonts.bold, lineHeight: 22 },
  /** Default text, list row titles. */
  body: { fontSize: 15, fontFamily: fonts.medium, lineHeight: 20 },
  /** Secondary info, subtitles. */
  meta: { fontSize: 13, fontFamily: fonts.medium, lineHeight: 18 },
  /** Small labels above groups, always uppercase. */
  overline: { fontSize: 12, fontFamily: fonts.semibold, letterSpacing: 0.7, lineHeight: 16, textTransform: "uppercase" }
} satisfies Record<string, TextStyle>;

/** How strongly the tag color covers a photo behind a Heute widget (0 = photo only, 1 = color only). The photo stays only lightly visible. */
export const widgetCoverLayerOpacity = 0.85;

/** Size of every tappable round icon button. */
export const touchTarget = 44;

/** Colors that stay the same in light and dark mode: shadows, the dim layer behind a modal and white text on fixed fills. */
export const overlay = {
  /** White text on photos, transit line badges and other fixed dark fills. */
  onFill: "#FFFFFF",
  black: "#000000",
  /** Dark band under a story title and the dark pill with its age. */
  photoBand: "rgba(0, 0, 0, 0.55)",
  /** Dark pill on a poster (rating). */
  photoPill: "rgba(0, 0, 0, 0.68)",
  scrim: "rgba(0, 0, 0, 0.4)",
  /** Gradient stops over a full screen story photo. */
  storyScrim: "rgba(0, 0, 0, 0.6)",
  storyScrimSoft: "rgba(0, 0, 0, 0.35)",
  onFillSoft: "rgba(255, 255, 255, 0.4)",
  shadow: "#000000"
} as const;
