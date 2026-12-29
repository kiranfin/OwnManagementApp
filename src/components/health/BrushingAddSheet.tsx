import { useEffect, useState } from "react";
import { View } from "react-native";
import { BrushingSlot, formatDuration } from "../../utils/brushing";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Text } from "../ui/Text";
import { ValueStepper } from "../ui/ValueStepper";

const PARTS: { label: BrushingSlot; minutes: number }[] = [
  { label: "Morgens", minutes: 7 * 60 + 15 },
  { label: "Mittags", minutes: 13 * 60 },
  { label: "Abends", minutes: 22 * 60 + 45 }
];
const TIME_STEP_MIN = 5;
const DURATION_STEP_SEC = 10;
const DEFAULT_DURATION_SEC = 120;
const MIN_DURATION_SEC = 30;
const MAX_DURATION_SEC = 600;
const DAY_MIN = 24 * 60;
/** Chips start with the part of the day that has just passed. */
const EVENING_FROM_HOUR = 17;
const MIDDAY_FROM_HOUR = 11;

type BrushingAddSheetProps = {
  onClose: () => void;
  /** `minutes` is the time of day. */
  onSave: (minutes: number, durationSec: number) => void;
  visible: boolean;
};

function partNow(hour: number) {
  if (hour >= EVENING_FROM_HOUR || hour < 5) return PARTS[2];
  return hour >= MIDDAY_FROM_HOUR ? PARTS[1] : PARTS[0];
}

const clockText = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

/** "Putzen nachtragen": part of the day, time and duration. */
export function BrushingAddSheet({ onClose, onSave, visible }: BrushingAddSheetProps) {
  const [minutes, setMinutes] = useState(PARTS[0].minutes);
  const [durationSec, setDurationSec] = useState(DEFAULT_DURATION_SEC);
  const [part, setPart] = useState<BrushingSlot>(PARTS[0].label);

  useEffect(() => {
    if (!visible) return;
    const start = partNow(new Date().getHours());
    setPart(start.label);
    setMinutes(start.minutes);
    setDurationSec(DEFAULT_DURATION_SEC);
  }, [visible]);

  return (
    <BottomSheet onClose={onClose} title="Putzen nachtragen" visible={visible}>
      <View className="gap-4 px-5 pb-6">
        <Text tone="muted" variant="bodyS">
          Für andere Bürsten oder wenn etwas fehlt. Den Druck kennt die App dann nicht.
        </Text>
        <ChipRow>
          {PARTS.map((entry) => (
            <Chip
              active={entry.label === part}
              key={entry.label}
              label={entry.label}
              onPress={() => {
                setPart(entry.label);
                setMinutes(entry.minutes);
              }}
            />
          ))}
        </ChipRow>
        <ValueStepper label="Uhrzeit" onStep={(direction) => setMinutes((value) => (value + direction * TIME_STEP_MIN + DAY_MIN) % DAY_MIN)} value={clockText(minutes)} />
        <ValueStepper
          atMax={durationSec >= MAX_DURATION_SEC}
          atMin={durationSec <= MIN_DURATION_SEC}
          label="Dauer"
          onStep={(direction) => setDurationSec((value) => value + direction * DURATION_STEP_SEC)}
          value={formatDuration(durationSec)}
        />
        <Button block onPress={() => onSave(minutes, durationSec)}>
          Hinzufügen
        </Button>
      </View>
    </BottomSheet>
  );
}
