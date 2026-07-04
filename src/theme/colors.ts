export const colors = {
  accent: "#6366F1",
  accentSoft: "#E9E9FF",
  background: "#F6F7FB",
  border: "#E3E6EF",
  card: "#FFFFFF",
  danger: "#EF4444",
  dangerSoft: "#FEE2E2",
  input: "#F0F2F7",
  muted: "#6E7485",
  primary: "#6366F1",
  primaryDark: "#4F46E5",
  success: "#10B981",
  successSoft: "#DDFBEF",
  text: "#151724",
  textSoft: "#303344",
  warning: "#F97316",
  warningSoft: "#FFEDD5"
};

export type AppColors = typeof colors;
export type ThemeMode = "light" | "dark";

export const darkColors = {
  ...colors,
  accentSoft: "#25264A",
  background: "#0F101A",
  border: "#262838",
  card: "#171925",
  input: "#202230",
  muted: "#9CA3AF",
  text: "#F8FAFC",
  textSoft: "#D7DAE4"
};

export const accentColors = ["#6366F1", "#8B5CF6", "#F43F5E", "#F97316", "#F59E0B", "#10B981", "#06B6D4", "#0EA5E9"];

export function getThemeColors(mode: ThemeMode, accent = colors.primary): AppColors {
  const palette = mode === "dark" ? darkColors : colors;

  return {
    ...palette,
    accent,
    accentSoft: mode === "dark" ? `${accent}24` : `${accent}16`,
    primary: accent,
    primaryDark: accent
  };
}
