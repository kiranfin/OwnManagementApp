import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CocAttackPlan } from "../../utils/coc";
import { Check, Sword } from "../ui/icons";
import { Text } from "../ui/Text";

const TITLE_TONE = { neutral: "ink", success: "success", warning: "warning" } as const;

/** One attack: a filled check when made, a dashed ring with a sword when still open. */
function Slot({ done, tone }: { done: boolean; tone: CocAttackPlan["tone"] }) {
  const tokens = useTokens();
  if (done) {
    return (
      <View className="size-11 items-center justify-center rounded-full bg-success">
        <Check color={tokens.onSuccess} size={20} />
      </View>
    );
  }
  const color = tone === "warning" ? tokens.warningText : tokens.inkFaint;
  return (
    <View className={`size-11 items-center justify-center rounded-full border-2 border-dashed ${tone === "warning" ? "border-warning-text" : "border-ink-faint"}`}>
      <Sword color={color} size={18} />
    </View>
  );
}

/** The player's attacks under the war board: what is still open, with one slot per attack. */
export function CocAttacksRow({ plan }: { plan: CocAttackPlan }) {
  const doneCount = plan.slots.filter((slot) => slot === "done").length;

  return (
    <View
      accessibilityLabel={`${plan.title}, ${plan.detail}${plan.slots.length ? `, ${doneCount} von ${plan.slots.length} gemacht` : ""}`}
      accessible
      className="flex-row items-center gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5"
    >
      <View className="min-w-0 flex-1">
        <Text tone={TITLE_TONE[plan.tone]} variant="h6">
          {plan.title}
        </Text>
        <Text tabular tone="muted" variant="caption">
          {plan.detail}
        </Text>
      </View>
      {plan.slots.map((slot, index) => (
        <Slot done={slot === "done"} key={index} tone={plan.tone} />
      ))}
    </View>
  );
}
