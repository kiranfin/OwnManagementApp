import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { useTokens } from "../../theme/useTokens";
import { Dialog } from "../ui/Dialog";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";

type CalendarModalProps = {
  onClose: () => void;
  onSelect: (isoDate: string) => void;
  value: string;
  visible: boolean;
};

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function buildMonth(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - ((first.getDay() + 6) % 7));

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, inMonth: date.getMonth() === month.getMonth(), iso: toIsoDate(date) };
  });
}

/** Month grid date picker; selecting a day closes it. Selected day is the accent disc, today a soft one. */
export function CalendarModal({ onClose, onSelect, value, visible }: CalendarModalProps) {
  const tokens = useTokens();
  const [month, setMonth] = useState(() => parseIsoDate(value) ?? new Date());
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildMonth(month), [month]);

  useEffect(() => {
    if (visible) setMonth(parseIsoDate(value) ?? new Date());
  }, [value, visible]);

  return (
    <Dialog onClose={onClose} visible={visible}>
      <View className="mb-2 flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="Vorheriger Monat"
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70"
          onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
        >
          <ChevronLeft color={tokens.ink} size={18} />
        </Pressable>
        <Text className="capitalize" variant="h5">
          {month.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}
        </Text>
        <Pressable
          accessibilityLabel="Nächster Monat"
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full bg-surface-sunken active:opacity-70"
          onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
        >
          <ChevronRight color={tokens.ink} size={18} />
        </Pressable>
      </View>

      <View className="flex-row flex-wrap">
        {WEEKDAYS.map((day) => (
          <Text className="mb-1 w-[14.285%] text-center" key={day} tone="muted" variant="caption">
            {day}
          </Text>
        ))}
        {days.map((day) => {
          const selected = day.iso === value;
          const today = day.iso === todayIso;
          return (
            <View className="w-[14.285%] items-center py-0.5" key={day.iso}>
              <Pressable
                accessibilityLabel={day.date.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className={`size-10 items-center justify-center rounded-full active:opacity-70 ${selected ? "bg-accent" : today ? "bg-accent-soft" : ""} ${day.inMonth ? "" : "opacity-35"}`}
                onPress={() => {
                  onSelect(day.iso);
                  onClose();
                }}
              >
                <Text tabular tone={selected ? "onAccent" : today ? "accent" : "ink"} variant="labelS">
                  {day.date.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Dialog>
  );
}
