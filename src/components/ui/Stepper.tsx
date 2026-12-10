import { useEffect, useState } from "react";
import { AccessibilityActionEvent, Pressable, TextInput, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Minus, Plus } from "./icons";
import { Text } from "./Text";

type StepperProps = {
  accessibilityLabel: string;
  /** Decimals shown and kept. 0 for whole numbers. */
  decimals?: number;
  max?: number;
  min?: number;
  onChange: (value: number) => void;
  step?: number;
  /** Unit after the value, for example "g" or "ml". */
  unit?: string;
  value: number;
};

const toNumber = (text: string) => Number(text.replace(",", "."));
const toText = (value: number, decimals: number) => value.toFixed(decimals).replace(".", ",");

/**
 * Minus, value and plus (44px targets). The value can also be typed. Screen readers get the adjustable
 * actions increment and decrement. Used for amounts, servings and goals.
 */
export function Stepper({ accessibilityLabel, decimals = 0, max = Number.POSITIVE_INFINITY, min = 0, onChange, step = 1, unit, value }: StepperProps) {
  const tokens = useTokens();
  const [text, setText] = useState(toText(value, decimals));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setText(toText(value, decimals));
  }, [decimals, editing, value]);

  const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next * 10 ** decimals) / 10 ** decimals));
  const change = (direction: -1 | 1) => onChange(clamp(value + direction * step));
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment") change(1);
    if (event.nativeEvent.actionName === "decrement") change(-1);
  };
  const commit = () => {
    setEditing(false);
    const typed = toNumber(text);
    onChange(Number.isFinite(typed) ? clamp(typed) : value);
  };

  return (
    <View
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="adjustable"
      accessibilityValue={{ text: `${toText(value, decimals)}${unit ? ` ${unit}` : ""}` }}
      className="flex-row items-center justify-between gap-2"
      onAccessibilityAction={onAction}
    >
      <Pressable accessibilityLabel="Weniger" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70" disabled={value <= min} onPress={() => change(-1)}>
        <Minus color={value <= min ? tokens.inkFaint : tokens.ink} size={20} />
      </Pressable>
      <View className="min-w-0 flex-1 flex-row items-baseline justify-center gap-1">
        <TextInput
          accessibilityLabel={`${accessibilityLabel}, Wert`}
          className="min-w-[56px] text-center text-[28px] font-bold text-ink"
          inputMode={decimals > 0 ? "decimal" : "numeric"}
          onBlur={commit}
          onChangeText={setText}
          onFocus={() => setEditing(true)}
          onSubmitEditing={commit}
          selectTextOnFocus
          value={text}
        />
        {unit ? (
          <Text tone="muted" variant="h6">
            {unit}
          </Text>
        ) : null}
      </View>
      <Pressable accessibilityLabel="Mehr" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70" disabled={value >= max} onPress={() => change(1)}>
        <Plus color={value >= max ? tokens.inkFaint : tokens.ink} size={20} />
      </Pressable>
    </View>
  );
}
