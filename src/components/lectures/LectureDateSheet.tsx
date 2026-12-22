import { useState } from "react";
import { View } from "react-native";
import { LectureDate } from "../../types";
import { dayNumber } from "../../utils/lectureLabels";
import { isoWeek, PlacedLecture } from "../../utils/lectures";
import { formatWeekday } from "../../utils/todoDates";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

export type PinChoice = { carries: boolean; uid: string | null };

type LectureDateSheetProps = {
  dates: LectureDate[];
  onClose: () => void;
  onPin: (choice: PinChoice) => void;
  placed: PlacedLecture;
  saving: boolean;
};

type StepperProps = { dates: LectureDate[]; onMove: (uid: string) => void; placed: PlacedLecture; saving: boolean };

/** Earlier and later through the lecture dates of the course. A lecture without a date can only go to an earlier one. */
function DateStepper({ dates, onMove, placed: { startAt, uid }, saving }: StepperProps) {
  const found = dates.findIndex((date) => date.uid === uid);
  const index = found < 0 ? dates.length : found;

  return (
    <View className="flex-row items-center gap-2 rounded-md bg-surface-sunken p-1.5">
      <IconButton accessibilityLabel="Ein Termin früher" disabled={saving || index <= 0} icon={ChevronLeft} onPress={() => onMove(dates[index - 1].uid)} />
      <View accessibilityLiveRegion="polite" className="flex-1 items-center">
        <Text variant="h6">{startAt ? `${formatWeekday(startAt)} ${dayNumber(startAt)}` : "Kein Termin"}</Text>
        <Text tone="muted" variant="bodyS">
          {startAt ? `KW ${isoWeek(new Date(startAt))}` : "Alle Termine sind vergeben"}
        </Text>
      </View>
      <IconButton accessibilityLabel="Ein Termin später" disabled={saving || index >= dates.length - 1} icon={ChevronRight} onPress={() => onMove(dates[index + 1].uid)} />
    </View>
  );
}

/** Moves one lecture to another date of its course. Every step is saved at once. */
export function LectureDateSheet({ dates, onClose, onPin, placed, saving }: LectureDateSheetProps) {
  const { lecture, uid } = placed;
  const [carries, setCarries] = useState(lecture.pinned ? lecture.carries : true);

  // The switch of a moved lecture is part of the stored pin, so it is saved right away.
  const changeCarries = (next: boolean) => {
    setCarries(next);
    if (lecture.pinned && uid) onPin({ carries: next, uid });
  };

  return (
    <BottomSheet onClose={onClose} title={`Vorlesung ${lecture.number}`}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24, paddingHorizontal: 20 }}>
        <Text className="-mt-2.5" tone="muted" variant="bodyS">
          {lecture.title}
        </Text>

        {lecture.dated ? (
          <Text variant="body">Das Datum kommt aus KiranfinStudy und lässt sich dort ändern.</Text>
        ) : (
          <>
            <DateStepper dates={dates} onMove={(target) => onPin({ carries, uid: target })} placed={placed} saving={saving} />
            <View className="min-h-12 flex-row items-center gap-3">
              <View className="flex-1">
                <Text variant="body">Folgende mitschieben</Text>
                <Text tone="muted" variant="bodyS">
                  Praktisch, wenn ein Termin ausgefallen ist
                </Text>
              </View>
              <Switch accessibilityLabel="Folgende mitschieben" disabled={saving} onChange={changeCarries} value={carries} />
            </View>
            {lecture.pinned ? (
              <Button
                disabled={saving}
                onPress={() => {
                  setCarries(true);
                  onPin({ carries: false, uid: null });
                }}
                variant="secondary"
              >
                Automatisch
              </Button>
            ) : null}
          </>
        )}

        <Button onPress={onClose}>Fertig</Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
