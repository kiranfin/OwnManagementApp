import { useTokens } from "../../theme/useTokens";
import { formatKcal, share } from "../../utils/nutrition";
import { CountUpText } from "../ui/CountUpText";
import { ProgressRing } from "../ui/ProgressRing";
import { Text } from "../ui/Text";

const SIZE = 128;
const STROKE = 12;

type CalorieRingProps = { budget: number; eaten: number };

/** Ring of the eaten share of the day budget with the remaining kcal in the middle. Over the budget it turns warning colored. */
export function CalorieRing({ budget, eaten }: CalorieRingProps) {
  const tokens = useTokens();
  const left = budget - eaten;
  const over = left < 0;

  return (
    <ProgressRing
      accessibilityLabel={`${formatKcal(eaten)} von ${formatKcal(budget)} kcal gegessen`}
      color={over ? tokens.warningText : tokens.tagRedText}
      size={SIZE}
      stroke={STROKE}
      trackColor={tokens.surfaceSunken}
      value={share(eaten, budget)}
    >
      <CountUpText format={formatKcal} value={Math.abs(left)} variant="h2" />
      <Text tone="muted" variant="caption">
        {over ? "kcal drüber" : "kcal übrig"}
      </Text>
    </ProgressRing>
  );
}
