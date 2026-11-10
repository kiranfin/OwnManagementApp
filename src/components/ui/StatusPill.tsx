import { StyleSheet, Text } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { radius } from "../../theme/tokens";

export type StatusTone = "danger" | "warning" | "success" | "accent" | "neutral";

export function statusToneColors(tone: StatusTone, colors: AppColors) {
  if (tone === "danger") return { background: colors.dangerSoft, fill: colors.danger, text: colors.dangerText };
  if (tone === "warning") return { background: colors.warningSoft, fill: colors.warning, text: colors.warningText };
  if (tone === "success") return { background: colors.successSoft, fill: colors.success, text: colors.successText };
  if (tone === "accent") return { background: colors.accentSoft, fill: colors.primary, text: colors.accentText };
  return { background: colors.input, fill: colors.muted, text: colors.muted };
}

/** Small rounded label for a state, e.g. "Heute", "1 Tag drüber", "Bald". */
export function StatusPill({ label, tone = "neutral" }: { label: string; tone?: StatusTone }) {
  const colors = useThemeColors();
  const toneColors = statusToneColors(tone, colors);

  return (
    <Text numberOfLines={1} style={[styles.pill, { backgroundColor: toneColors.background, color: toneColors.text }]}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radius.full,
    fontSize: 11,
    fontWeight: "600",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 3
  }
});
