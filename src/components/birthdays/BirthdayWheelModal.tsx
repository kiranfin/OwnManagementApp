import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { daysInBirthdayMonth, MONTH_NAMES } from "../../utils/birthdays";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Text } from "../ui/Text";
import { Wheel } from "../todos/TimeWheelModal";

const MIN_YEAR = 1900;
/** Wheel value for "no year". */
const UNKNOWN_YEAR = 0;

export type BirthdayDateValue = { day: number; month: number; year: number | null };

type BirthdayWheelModalProps = {
  onClose: () => void;
  onConfirm: (value: BirthdayDateValue) => void;
  value: BirthdayDateValue;
  visible: boolean;
};

function formatYear(value: number) {
  return value === UNKNOWN_YEAR ? "Unbekannt" : `${value}`;
}

function formatMonth(value: number) {
  return MONTH_NAMES[value - 1];
}

function formatDay(value: number) {
  return `${value}`.padStart(2, "0");
}

/** Day / month / year wheels in a centered card. The year is optional ("Unbekannt"). */
export function BirthdayWheelModal({ onClose, onConfirm, value, visible }: BirthdayWheelModalProps) {
  const [day, setDay] = useState(value.day);
  const [month, setMonth] = useState(value.month);
  const [year, setYear] = useState(value.year ?? UNKNOWN_YEAR);

  useEffect(() => {
    if (!visible) return;
    setDay(value.day);
    setMonth(value.month);
    setYear(value.year ?? UNKNOWN_YEAR);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the wheel starts from the value only when it opens, scrolling must not be reset
  }, [visible]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return [UNKNOWN_YEAR, ...Array.from({ length: current - MIN_YEAR + 1 }, (_, index) => current - index)];
  }, []);

  const dayCount = daysInBirthdayMonth(month, year === UNKNOWN_YEAR ? null : year);
  const days = useMemo(() => Array.from({ length: dayCount }, (_, index) => index + 1), [dayCount]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, index) => index + 1), []);
  const clampedDay = Math.min(day, dayCount);

  return (
    <Dialog className="w-[88%] gap-3.5" onClose={onClose} visible={visible}>
      <Text className="text-center" variant="h5">
        Geburtstag
      </Text>

      <View className="flex-row justify-center gap-2">
        <Text className="w-[60px] text-center uppercase" tone="muted" variant="caption">
          Tag
        </Text>
        <Text className="w-[108px] text-center uppercase" tone="muted" variant="caption">
          Monat
        </Text>
        <Text className="w-24 text-center uppercase" tone="muted" variant="caption">
          Jahr
        </Text>
      </View>

      <View className="flex-row justify-center gap-2">
        {/* The key remounts the day wheel when the month length changes so its scroll position follows. */}
        <Wheel formatLabel={formatDay} key={`day-${dayCount}`} onChange={setDay} value={clampedDay} values={days} width={60} />
        <Wheel formatLabel={formatMonth} onChange={setMonth} value={month} values={months} width={108} />
        <Wheel formatLabel={formatYear} onChange={setYear} value={year} values={years} width={96} />
      </View>

      <Text className="text-center" tone="muted" variant="caption">
        Das Jahr ist optional. Ohne Jahr wird kein Alter angezeigt.
      </Text>

      <View className="flex-row gap-2.5 border-t border-line pt-3">
        <Button onPress={onClose} style={{ flex: 1 }} variant="outline">
          Abbrechen
        </Button>
        <Button
          onPress={() => {
            onConfirm({ day: clampedDay, month, year: year === UNKNOWN_YEAR ? null : year });
            onClose();
          }}
          style={{ flex: 1 }}
        >
          Fertig
        </Button>
      </View>
    </Dialog>
  );
}
