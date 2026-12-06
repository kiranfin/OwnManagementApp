import { baseTokens, ThemeMode } from "./palette";

export type { ThemeMode };

/** Old color names. Still used by screens that are not rebuilt on the new kit yet. */
export type AppColors = {
  accent: string;
  accentSoft: string;
  accentText: string;
  background: string;
  border: string;
  card: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  input: string;
  muted: string;
  /** Content color on accent and success fills (buttons, checks). */
  onAccent: string;
  primary: string;
  primaryDark: string;
  success: string;
  successSoft: string;
  successText: string;
  text: string;
  textSoft: string;
  warning: string;
  warningSoft: string;
  warningText: string;
};

const light = baseTokens.light;

/** Static light colors for code outside React components. */
export const colors: AppColors = {
  accent: "#2E55A3",
  accentSoft: "#E4EAF6",
  accentText: "#2E55A3",
  background: light.paper,
  border: light.line,
  card: light.surface,
  danger: light.danger,
  dangerSoft: light.dangerSoft,
  dangerText: light.dangerText,
  input: light.surfaceSunken,
  muted: light.inkMuted,
  onAccent: light.onSuccess,
  primary: "#2E55A3",
  primaryDark: "#2E55A3",
  success: light.success,
  successSoft: light.successSoft,
  successText: light.successText,
  text: light.ink,
  textSoft: light.inkSoft,
  warning: light.warning,
  warningSoft: light.warningSoft,
  warningText: light.warningText
};

/** Legacy picker colors, still the market color choices in Einkauf. */
export const accentColors = ["#6366F1", "#8B5CF6", "#F43F5E", "#F97316", "#F59E0B", "#10B981", "#06B6D4", "#0EA5E9"];
