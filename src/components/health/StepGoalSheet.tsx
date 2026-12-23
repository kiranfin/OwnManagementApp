import { useEffect, useState } from "react";
import { View } from "react-native";
import { NutritionProfile, NutritionProfileResponse } from "../../types";
import { formatSteps, STEP_GOAL_MAX, STEP_GOAL_MIN, STEP_GOAL_PRESETS, STEP_GOAL_STEP, STEP_LENGTH_MAX, STEP_LENGTH_MIN } from "../../utils/steps";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Stepper } from "../ui/Stepper";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

type StepGoalSheetProps = {
  /** "Im Schnitt der letzten 7 Tage …", null while the days are not loaded. */
  hint: string | null;
  onClose: () => void;
  onSave: (patch: Pick<NutritionProfile, "stepGoal" | "stepGoalNotify" | "stepLengthCm">) => void;
  profile: NutritionProfileResponse | undefined;
  visible: boolean;
};

/** Schrittziel: goal in steps of 500 with quick picks, the step length for the km and the "goal reached" notification. */
export function StepGoalSheet({ hint, onClose, onSave, profile, visible }: StepGoalSheetProps) {
  const [goal, setGoal] = useState(10000);
  const [length, setLength] = useState(72);
  const [notify, setNotify] = useState(true);

  useEffect(() => {
    if (!visible || !profile) return;
    setGoal(profile.computed.stepGoal);
    setLength(profile.computed.stepLengthCm);
    setNotify(profile.profile.stepGoalNotify);
  }, [profile, visible]);

  const estimated = profile?.profile.stepLengthCm === null;
  // An untouched estimate stays null, so it keeps following the height.
  const ownLength = estimated && length === profile?.computed.stepLengthCm ? null : length;

  return (
    <BottomSheet onClose={onClose} title="Schrittziel" visible={visible}>
      <View className="gap-4 px-5 pb-6">
        <Text tone="muted" variant="bodyS">Wie viele Schritte willst du am Tag schaffen?</Text>
        <Stepper accessibilityLabel="Schrittziel" live max={STEP_GOAL_MAX} min={STEP_GOAL_MIN} onChange={setGoal} step={STEP_GOAL_STEP} unit="Schritte" value={goal} />
        <ChipRow>
          {STEP_GOAL_PRESETS.map((preset) => (
            <Chip active={preset === goal} key={preset} label={formatSteps(preset)} onPress={() => setGoal(preset)} />
          ))}
        </ChipRow>
        {hint ? (
          <View className="rounded-sm bg-surface-sunken px-3 py-2.5">
            <Text tone="soft" variant="bodyS">
              {hint}
            </Text>
          </View>
        ) : null}
        <View className="gap-1.5">
          <Text tone="muted" variant="caption">{estimated && ownLength === null ? "Schrittlänge, geschätzt aus deiner Größe" : "Schrittlänge, für die km"}</Text>
          <Stepper accessibilityLabel="Schrittlänge" live max={STEP_LENGTH_MAX} min={STEP_LENGTH_MIN} onChange={setLength} unit="cm" value={length} />
        </View>
        <ListGroup>
          <ListRow
            right={<Switch accessibilityLabel="Melden, wenn das Ziel erreicht ist" onChange={setNotify} value={notify} />}
            subtitle="Eine kurze Benachrichtigung"
            title="Melden, wenn ich es geschafft habe"
          />
        </ListGroup>
        <Button block onPress={() => onSave({ stepGoal: goal, stepGoalNotify: notify, stepLengthCm: ownLength })}>
          Speichern
        </Button>
      </View>
    </BottomSheet>
  );
}
