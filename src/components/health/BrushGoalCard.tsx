import { View } from "react-native";
import { formatDuration } from "../../utils/brushing";
import { Text } from "../ui/Text";
import { ValueStepper } from "../ui/ValueStepper";

const DURATION_STEP_SEC = 10;
/** The limits of the backend. */
const MIN_GOAL_SEC = 60;
const MAX_GOAL_SEC = 300;
const MIN_PER_DAY = 1;
const MAX_PER_DAY = 5;

type BrushGoalCardProps = {
  goalSec: number;
  onChange: (patch: { brushGoalSec?: number; brushPerDay?: number }) => void;
  perDay: number;
};

/** How long one brushing should take and how often a day. */
export function BrushGoalCard({ goalSec, onChange, perDay }: BrushGoalCardProps) {
  return (
    <View className="gap-3.5 rounded-md border border-line bg-surface px-4 py-3.5">
      <Text variant="h6">Dein Ziel</Text>
      <ValueStepper
        atMax={goalSec >= MAX_GOAL_SEC}
        atMin={goalSec <= MIN_GOAL_SEC}
        label="Dauer pro Mal"
        onStep={(direction) => onChange({ brushGoalSec: goalSec + direction * DURATION_STEP_SEC })}
        value={formatDuration(goalSec)}
      />
      <ValueStepper atMax={perDay >= MAX_PER_DAY} atMin={perDay <= MIN_PER_DAY} label="Mal pro Tag" onStep={(direction) => onChange({ brushPerDay: perDay + direction })} value={String(perDay)} />
    </View>
  );
}
