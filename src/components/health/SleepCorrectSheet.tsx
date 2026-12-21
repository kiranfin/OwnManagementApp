import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { SleepNight } from "../../types";
import { clockToIso, formatDuration, isoToClock } from "../../utils/sleep";
import { TimeWheelModal } from "../todos/TimeWheelModal";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";

const DEFAULT_BED = "23:00";
const DEFAULT_WAKE = "07:00";
const MS_PER_MIN = 60_000;

type SleepCorrectSheetProps = {
  /** The wake day of the night. */
  day: string;
  onClose: () => void;
  onIgnore?: () => void;
  onSave: (bedAt: string, wakeAt: string) => void;
  /** The night to correct, null to add one by hand. */
  night: SleepNight | null;
  visible: boolean;
};

function TimeRow({ label, onPress, value }: { label: string; onPress: () => void; value: string }) {
  return (
    <Pressable accessibilityLabel={`${label}, ${value}`} accessibilityRole="button" className="min-h-14 flex-row items-center justify-between rounded-sm bg-surface-sunken px-4 active:opacity-70" onPress={onPress}>
      <Text tone="soft" variant="bodyS">
        {label}
      </Text>
      <Text tabular variant="h4">
        {value}
      </Text>
    </Pressable>
  );
}

/** "Zeiten korrigieren" and "Nacht eintragen": the two times of the night on the clock wheel, and throwing the night away. */
export function SleepCorrectSheet({ day, night, onClose, onIgnore, onSave, visible }: SleepCorrectSheetProps) {
  const [bed, setBed] = useState(DEFAULT_BED);
  const [wake, setWake] = useState(DEFAULT_WAKE);
  const [picker, setPicker] = useState<"bed" | "wake" | null>(null);

  useEffect(() => {
    if (!visible) return;
    setBed(night ? isoToClock(night.bedAt) : DEFAULT_BED);
    setWake(night ? isoToClock(night.wakeAt) : DEFAULT_WAKE);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the times start from the night only when the sheet opens, picking must not reset them
  }, [visible]);

  const bedAt = clockToIso(day, bed, "bed");
  const wakeAt = clockToIso(day, wake, "wake");
  const span = Math.round((Date.parse(wakeAt) - Date.parse(bedAt)) / MS_PER_MIN);
  const problem = span <= 0 ? "Aufwachen muss nach dem Einschlafen liegen." : span > 20 * 60 ? "Eine Nacht darf höchstens 20 Stunden dauern." : null;

  return (
    <>
      <BottomSheet onClose={onClose} title={night ? "Zeiten korrigieren" : "Nacht eintragen"} visible={visible}>
        <View className="gap-3 px-5 pb-6">
          <Text tone="muted" variant="bodyS">Tippe auf eine Zeit. Was du hier einstellst, wird nie mehr von der Schätzung überschrieben.</Text>
          <TimeRow label="Eingeschlafen" onPress={() => setPicker("bed")} value={bed} />
          <TimeRow label="Aufgewacht" onPress={() => setPicker("wake")} value={wake} />
          <Text tone={problem ? "danger" : "soft"} variant="bodyS">
            {problem ?? `Das sind ${formatDuration(span - (night?.awakeMin ?? 0))} Schlaf.`}
          </Text>
          <Button block disabled={problem !== null} onPress={() => onSave(bedAt, wakeAt)}>
            Speichern
          </Button>
          {night && onIgnore ? (
            <Button block onPress={onIgnore} variant="danger-text">
              Diese Nacht ignorieren
            </Button>
          ) : null}
        </View>
      </BottomSheet>
      <TimeWheelModal onClose={() => setPicker(null)} onConfirm={(time) => (picker === "bed" ? setBed(time) : setWake(time))} title={picker === "bed" ? "Eingeschlafen" : "Aufgewacht"} value={picker === "bed" ? bed : wake} visible={picker !== null} />
    </>
  );
}
