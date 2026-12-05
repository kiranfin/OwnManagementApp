import { View } from "react-native";
import { AppColors } from "../../theme/colors";
import { Text } from "./Text";

export type StatusTone = "danger" | "warning" | "success" | "accent" | "neutral";

/** Fill, soft background and text color of a status tone, for places that need plain values. */
export function statusToneColors(tone: StatusTone, colors: AppColors) {
  if (tone === "danger") return { background: colors.dangerSoft, fill: colors.danger, text: colors.dangerText };
  if (tone === "warning") return { background: colors.warningSoft, fill: colors.warning, text: colors.warningText };
  if (tone === "success") return { background: colors.successSoft, fill: colors.success, text: colors.successText };
  if (tone === "accent") return { background: colors.accentSoft, fill: colors.primary, text: colors.accentText };
  return { background: colors.input, fill: colors.muted, text: colors.muted };
}

const pillClasses: Record<StatusTone, string> = {
  accent: "bg-accent-soft",
  danger: "bg-danger-soft",
  neutral: "bg-surface-sunken",
  success: "bg-success-soft",
  warning: "bg-warning-soft"
};

const pillTones: Record<StatusTone, "accent" | "danger" | "soft" | "success" | "warning"> = {
  accent: "accent",
  danger: "danger",
  neutral: "soft",
  success: "success",
  warning: "warning"
};

/** Small full-radius label for a state, e.g. "Heute", "1 Tag drüber", "Bald". */
export function StatusPill({ label, tone = "neutral" }: { label: string; tone?: StatusTone }) {
  return (
    <View className={`h-6 justify-center self-start rounded-full px-2 ${pillClasses[tone]}`}>
      <Text numberOfLines={1} tone={pillTones[tone]} variant="caption">
        {label}
      </Text>
    </View>
  );
}
