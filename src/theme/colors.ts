export const colors = {
  accent: "#6366F1",
  accentSoft: "#E9E9FF",
  /** Accent shade for text and icons on surfaces (lighter in dark mode so it stays readable). */
  accentText: "#6366F1",
  background: "#F5F6FA",
  border: "#E4E7EE",
  card: "#FFFFFF",
  danger: "#EF4444",
  dangerSoft: "#FDECEC",
  dangerText: "#B91C1C",
  input: "#EEF0F5",
  muted: "#646B7E",
  primary: "#6366F1",
  primaryDark: "#4F46E5",
  success: "#10B981",
  successSoft: "#E3F7EE",
  successText: "#047857",
  text: "#12141F",
  textSoft: "#3A3F52",
  warning: "#F97316",
  warningSoft: "#FFF1E6",
  warningText: "#C2410C"
};

export type AppColors = typeof colors;
export type ThemeMode = "light" | "dark";

export const darkColors: AppColors = {
  ...colors,
  accentSoft: "#25264A",
  background: "#0E0F17",
  border: "#262838",
  card: "#171925",
  dangerSoft: "rgba(239, 68, 68, 0.16)",
  dangerText: "#FCA5A5",
  input: "#20222F",
  muted: "#9AA0B0",
  successSoft: "rgba(16, 185, 129, 0.16)",
  successText: "#6EE7B7",
  text: "#F3F4F8",
  textSoft: "#C9CCD8",
  warningSoft: "rgba(249, 115, 22, 0.16)",
  warningText: "#FDBA74"
};

export const accentColors = ["#6366F1", "#8B5CF6", "#F43F5E", "#F97316", "#F59E0B", "#10B981", "#06B6D4", "#0EA5E9"];

/** Mixes a #RRGGBB color with white. amount 0 keeps the color, 1 returns white. */
function lighten(hex: string, amount: number) {
  const value = hex.replace("#", "");
  if (value.length !== 6) return hex;

  const channel = (index: number) => {
    const color = parseInt(value.slice(index, index + 2), 16);
    return Math.round(color + (255 - color) * amount)
      .toString(16)
      .padStart(2, "0");
  };

  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export function getThemeColors(mode: ThemeMode, accent = colors.primary): AppColors {
  const palette = mode === "dark" ? darkColors : colors;

  return {
    ...palette,
    accent,
    accentSoft: mode === "dark" ? `${accent}24` : `${accent}16`,
    accentText: mode === "dark" ? lighten(accent, 0.4) : accent,
    primary: accent,
    primaryDark: accent
  };
}
