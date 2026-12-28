import { AccessibilityActionEvent, Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Minus, Plus } from "./icons";
import { Text } from "./Text";

type ValueStepperProps = {
  label: string;
  /** Disables the minus button at the lower end. */
  atMin?: boolean;
  atMax?: boolean;
  onStep: (direction: -1 | 1) => void;
  /** The value as it is shown, e.g. "22:45" or "2:00". */
  value: string;
};

/**
 * Label, minus, a formatted value and plus (44px targets), for values that are only stepped, like a clock time or a
 * duration. For a number that can also be typed use `Stepper`.
 */
export function ValueStepper({ atMax, atMin, label, onStep, value }: ValueStepperProps) {
  const tokens = useTokens();
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment" && !atMax) onStep(1);
    if (event.nativeEvent.actionName === "decrement" && !atMin) onStep(-1);
  };

  return (
    <View
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      accessibilityValue={{ text: value }}
      className="flex-row items-center gap-2"
      onAccessibilityAction={onAction}
    >
      <Text className="min-w-0 flex-1" variant="h6">
        {label}
      </Text>
      <Pressable accessibilityLabel={`${label} verringern`} accessibilityRole="button" className="size-11 items-center justify-center rounded-sm bg-surface-sunken active:opacity-70" disabled={atMin} onPress={() => onStep(-1)}>
        <Minus color={atMin ? tokens.inkFaint : tokens.ink} size={18} />
      </Pressable>
      <Text className="w-[76px] text-center" tabular variant="h3">
        {value}
      </Text>
      <Pressable accessibilityLabel={`${label} erhöhen`} accessibilityRole="button" className="size-11 items-center justify-center rounded-sm bg-surface-sunken active:opacity-70" disabled={atMax} onPress={() => onStep(1)}>
        <Plus color={atMax ? tokens.inkFaint : tokens.ink} size={18} />
      </Pressable>
    </View>
  );
}
