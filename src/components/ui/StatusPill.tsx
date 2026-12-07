import { View } from "react-native";
import type { Tokens } from "../../theme/palette";
import { Text } from "./Text";

export type StatusTone = "danger" | "warning" | "success" | "accent" | "neutral";

/** Fill, soft background and text color of a status tone, for places that need plain values. */
export function statusToneColors(tone: StatusTone, tokens: Tokens) {
  if (tone === "danger") return { background: tokens.dangerSoft, fill: tokens.danger, text: tokens.dangerText };
  if (tone === "warning") return { background: tokens.warningSoft, fill: tokens.warning, text: tokens.warningText };
  if (tone === "success") return { background: tokens.successSoft, fill: tokens.success, text: tokens.successText };
  if (tone === "accent") return { background: tokens.accentSoft, fill: tokens.accent, text: tokens.accentText };
  return { background: tokens.surfaceSunken, fill: tokens.inkMuted, text: tokens.inkMuted };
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
