import { View } from "react-native";
import { Text } from "./Text";

export type CodeState = "idle" | "invalid" | "valid";

const OUTLINE: Record<CodeState, string> = {
  idle: "border-line-strong bg-surface",
  invalid: "border-danger-text bg-danger-soft",
  valid: "border-accent bg-accent-soft"
};

type CodeBoxesProps = {
  /** The box being typed in. */
  focusAt?: number;
  /** How many boxes: six for an invite code, four for a PIN. */
  length: number;
  /** Shows a dot instead of the typed character (a PIN). */
  masked?: boolean;
  state: CodeState;
  value: string;
};

/** A short code as boxes. Display only, the input (the system keyboard or a pad) sits next to it. */
export function CodeBoxes({ focusAt, length, masked, state, value }: CodeBoxesProps) {
  return (
    <View className="flex-row justify-between gap-2">
      {Array.from({ length }, (_, index) => (
        <View
          className={`h-14 flex-1 items-center justify-center rounded-sm border-2 ${focusAt === index ? "border-focus bg-surface" : OUTLINE[state]}`}
          key={index}
        >
          <Text variant="h3">{value[index] ? (masked ? "•" : value[index]) : ""}</Text>
        </View>
      ))}
    </View>
  );
}
