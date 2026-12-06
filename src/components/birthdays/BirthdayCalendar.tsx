import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Birthday } from "../../types";
import { buildWeeks, rangeTitle, shiftAnchor, startOfMonth, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { groupByDayForMonth, MONTH_NAMES, namesWithAge } from "../../utils/birthdays";
import { isSameDay, startOfDay, toIsoDate } from "../../utils/todoDates";
import { Card } from "../ui/Card";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";

type BirthdayCalendarProps = {
  birthdays: Birthday[];
};

/** Month grid: birthday days are soft red discs, today is the accent disc. Tapping a day lists the names below. */
export function BirthdayCalendar({ birthdays }: BirthdayCalendarProps) {
  const tokens = useTokens();
  const today = startOfDay(new Date());
  const [anchor, setAnchor] = useState(() => startOfMonth(today));
  const [selected, setSelected] = useState(today);

  const weeks = useMemo(() => buildWeeks("month", anchor), [anchor]);
  const byDay = useMemo(() => groupByDayForMonth(birthdays, anchor), [birthdays, anchor]);
  const month = anchor.getMonth();

  const shiftMonth = (direction: -1 | 1) => {
    const next = shiftAnchor("month", anchor, direction);
    setAnchor(next);
    setSelected(next.getMonth() === today.getMonth() && next.getFullYear() === today.getFullYear() ? today : next);
  };

  const selectedBirthdays = selected.getMonth() === month ? (byDay.get(toIsoDate(selected)) ?? []) : [];
  const selectedLabel = `${selected.getDate()}. ${MONTH_NAMES[selected.getMonth()]}`;

  return (
    <Card className="gap-2 px-3 pb-3.5 pt-3">
      <View className="flex-row items-center justify-between">
        <Pressable accessibilityLabel="Vorheriger Monat" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => shiftMonth(-1)}>
          <ChevronLeft color={tokens.inkSoft} size={20} />
        </Pressable>
        <Text variant="h5">{rangeTitle("month", weeks, anchor)}</Text>
        <Pressable accessibilityLabel="Nächster Monat" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => shiftMonth(1)}>
          <ChevronRight color={tokens.inkSoft} size={20} />
        </Pressable>
      </View>

      <View className="flex-row">
        {WEEKDAY_LABELS.map((label, index) => (
          <Text className={`flex-1 pb-1 text-center ${index === 5 ? "text-saturday" : index === 6 ? "text-sunday" : ""}`} key={label} tone="muted" variant="caption">
            {label}
          </Text>
        ))}
      </View>

      {weeks.map((week) => (
        <View className="flex-row" key={toIsoDate(week[0])}>
          {week.map((day) => {
            const outside = day.getMonth() !== month;
            const isToday = isSameDay(day, today);
            const isSelected = !outside && isSameDay(day, selected);
            const hasBirthday = !outside && byDay.has(toIsoDate(day));
            const disc = isToday ? "bg-accent" : hasBirthday ? "bg-tag-red" : "";
            const textClass = isToday ? "text-on-accent" : hasBirthday ? "text-tag-red-text" : outside ? "text-ink-muted opacity-45" : "text-ink";

            return (
              <Pressable
                accessibilityLabel={outside ? undefined : `${day.getDate()}. ${MONTH_NAMES[month]}${hasBirthday ? ", Geburtstag" : ""}`}
                accessibilityRole="button"
                className="h-11 flex-1 items-center justify-center"
                disabled={outside}
                key={toIsoDate(day)}
                onPress={() => setSelected(day)}
              >
                <View className={`size-9 items-center justify-center rounded-full ${disc} ${isSelected ? "border-2 border-accent" : ""}`}>
                  <Text className={textClass} tabular variant={isToday || hasBirthday ? "labelS" : "body"}>
                    {day.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View className="flex-row items-center gap-2 border-t border-line pt-2.5">
        {selectedBirthdays.length ? (
          <>
            <View className="size-1.5 rounded-full bg-tag-red-text" />
            <Text className="flex-1" tone="soft" variant="bodyS">
              <Text variant="labelS">{selectedLabel}: </Text>
              {namesWithAge(selectedBirthdays, selected)}
            </Text>
          </>
        ) : (
          <Text tone="muted" variant="bodyS">
            Keine Geburtstage am {selectedLabel}
          </Text>
        )}
      </View>
    </Card>
  );
}
