import { useEffect, useRef, useState } from "react";
import { AccessibilityActionEvent, Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Minus, Plus } from "./icons";
import { Input } from "./Input";
import { Text } from "./Text";

type StepperProps = {
  accessibilityLabel: string;
  /** Decimals shown and kept. 0 for whole numbers. */
  decimals?: number;
  /**
   * Reports the value while it is typed, not only when the field is left. For forms with a save button: a press on it does not
   * take the focus from the field. Leave it out where every change is saved at once.
   */
  live?: boolean;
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
export function Stepper({ accessibilityLabel, decimals = 0, live = false, max = Number.POSITIVE_INFINITY, min = 0, onChange, step = 1, unit, value }: StepperProps) {
  const tokens = useTokens();
  const [text, setText] = useState(toText(value, decimals));
  const [editing, setEditing] = useState(false);

  /** The last value reported from here, so a change from outside (an amount chip) can be told apart from the typed one. */
  const reported = useRef(value);

  useEffect(() => {
    if (!editing || value !== reported.current) setText(toText(value, decimals));
    reported.current = value;
  }, [decimals, editing, value]);

  const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next * 10 ** decimals) / 10 ** decimals));
  const typed = editing && text.trim() ? toNumber(text) : Number.NaN;
  /** What is on screen: the buttons count from a number that is still being typed. */
  const current = Number.isFinite(typed) ? clamp(typed) : value;

  const report = (next: number) => {
    reported.current = next;
    if (next !== value) onChange(next);
  };
  const change = (direction: -1 | 1) => {
    const next = clamp(current + direction * step);
    if (editing) setText(toText(next, decimals));
    report(next);
  };
  const type = (next: string) => {
    setText(next);
    const number = next.trim() ? toNumber(next) : Number.NaN;
    if (live && Number.isFinite(number)) report(clamp(number));
  };
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment") change(1);
    if (event.nativeEvent.actionName === "decrement") change(-1);
  };
  const commit = () => {
    setEditing(false);
    setText(toText(current, decimals));
    report(current);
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
      <Pressable accessibilityLabel="Weniger" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70" disabled={current <= min} onPress={() => change(-1)}>
        <Minus color={current <= min ? tokens.inkFaint : tokens.ink} size={20} />
      </Pressable>
      <View className="min-w-0 flex-1 flex-row items-baseline justify-center gap-1">
        <Input
          accessibilityLabel={`${accessibilityLabel}, Wert`}
          className="min-w-[56px] text-center text-[28px] font-bold text-ink"
          inputMode={decimals > 0 ? "decimal" : "numeric"}
          onBlur={commit}
          onChangeText={type}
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
      <Pressable accessibilityLabel="Mehr" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70" disabled={current >= max} onPress={() => change(1)}>
        <Plus color={current >= max ? tokens.inkFaint : tokens.ink} size={20} />
      </Pressable>
    </View>
  );
}
