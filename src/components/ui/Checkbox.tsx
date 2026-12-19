import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import { useCheckPop } from "../../hooks/useCheckPop";
import { useTokens } from "../../theme/useTokens";
import { Check } from "./icons";

type CheckboxProps = {
  accessibilityLabel: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

/** Rounded square checkbox (22px, radius 6) for Einkauf, checklists and settings lists. */
export function Checkbox({ accessibilityLabel, checked, disabled, onChange }: CheckboxProps) {
  const tokens = useTokens();
  const pop = useCheckPop(checked);

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: Boolean(disabled) }}
      className={`size-11 items-center justify-center ${disabled ? "opacity-40" : ""}`}
      disabled={disabled}
      onPress={() => onChange(!checked)}
    >
      <Animated.View style={pop}>
        <View className={`size-[22px] items-center justify-center rounded-xs ${checked ? "bg-accent" : "border-2 border-line-strong"}`}>
          {checked ? <Check color={tokens.onAccent} size={14} strokeWidth={3} /> : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

type TodoCheckProps = {
  accessibilityLabel: string;
  done: boolean;
  /** Danger ring for overdue todos. */
  overdue?: boolean;
  onPress: () => void;
};

/** Round todo bullet (24px) that becomes a green check when done. */
export function TodoCheck({ accessibilityLabel, done, onPress, overdue }: TodoCheckProps) {
  const tokens = useTokens();
  const ring = overdue ? "border-2 border-danger-text" : "border-2 border-line-strong";
  const pop = useCheckPop(done);

  return (
    <Pressable accessibilityLabel={accessibilityLabel} accessibilityRole="checkbox" accessibilityState={{ checked: done }} className="size-11 items-center justify-center" onPress={onPress}>
      <Animated.View style={pop}>
        <View className={`size-6 items-center justify-center rounded-full ${done ? "bg-success" : ring}`}>
          {done ? <Check color={tokens.onSuccess} size={14} strokeWidth={3} /> : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}
