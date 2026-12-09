import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { formatKcal, share } from "../../utils/nutrition";
import { Text } from "../ui/Text";

const SIZE = 128;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type CalorieRingProps = { budget: number; eaten: number };

/** Ring of the eaten share of the day budget with the remaining kcal in the middle. Over the budget it turns warning colored. */
export function CalorieRing({ budget, eaten }: CalorieRingProps) {
  const tokens = useTokens();
  const left = budget - eaten;
  const over = left < 0;
  const filled = Math.min(1, share(eaten, budget)) * CIRCUMFERENCE;

  return (
    <View
      accessibilityLabel={`${formatKcal(eaten)} von ${formatKcal(budget)} kcal gegessen`}
      accessibilityRole="image"
      className="items-center justify-center"
      style={{ height: SIZE, width: SIZE }}
    >
      <Svg height={SIZE} width={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} fill="none" r={RADIUS} stroke={tokens.surfaceSunken} strokeWidth={STROKE} />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          fill="none"
          origin={`${SIZE / 2}, ${SIZE / 2}`}
          r={RADIUS}
          rotation={-90}
          stroke={over ? tokens.warningText : tokens.tagRedText}
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          strokeLinecap="round"
          strokeWidth={STROKE}
        />
      </Svg>
      <View className="absolute items-center">
        <Text tabular variant="h2">
          {formatKcal(Math.abs(left))}
        </Text>
        <Text tone="muted" variant="caption">
          {over ? "kcal drüber" : "kcal übrig"}
        </Text>
      </View>
    </View>
  );
}
