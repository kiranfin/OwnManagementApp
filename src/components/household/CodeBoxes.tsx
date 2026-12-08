import { View } from "react-native";
import { INVITE_CODE_LENGTH } from "../../utils/invite";
import { Text } from "../ui/Text";

export type CodeState = "idle" | "invalid" | "valid";

const OUTLINE: Record<CodeState, string> = {
  idle: "border-line-strong bg-surface",
  invalid: "border-danger-text bg-danger-soft",
  valid: "border-accent bg-accent-soft"
};

/** The invite code as six boxes. Display only, the input sits on top of it. `focusAt` marks the box being typed in. */
export function CodeBoxes({ focusAt, state, value }: { focusAt?: number; state: CodeState; value: string }) {
  return (
    <View className="flex-row justify-between gap-2">
      {Array.from({ length: INVITE_CODE_LENGTH }, (_, index) => (
        <View
          className={`h-14 flex-1 items-center justify-center rounded-sm border-2 ${focusAt === index ? "border-focus bg-surface" : OUTLINE[state]}`}
          key={index}
        >
          <Text variant="h3">{value[index] ?? ""}</Text>
        </View>
      ))}
    </View>
  );
}
