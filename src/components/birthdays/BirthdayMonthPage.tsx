import { memo, useMemo } from "react";
import { Pressable, View } from "react-native";
import { Birthday } from "../../types";
import { groupByDayForMonth, MONTH_NAMES } from "../../utils/birthdays";
import { buildWeeks } from "../../utils/calendarGrid";
import { isSameDay, parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { Text } from "../ui/Text";

type BirthdayMonthPageProps = {
  /** First day of this page's month as "YYYY-MM-DD" (see `pageAnchorIso`). */
  anchorIso: string;
  birthdays: Birthday[];
  onPick: (day: Date) => void;
  /** Only the shown page marks the selected day. */
  selected: Date | null;
  today: Date;
};

/** The day grid of one month: birthday days are soft red discs, today is the accent disc. Memoized on its month for the swipe pager. */
export const BirthdayMonthPage = memo(function BirthdayMonthPage({ anchorIso, birthdays, onPick, selected, today }: BirthdayMonthPageProps) {
  // The string always comes from toIsoDate, so it parses.
  const pageAnchor = useMemo(() => parseIsoDate(anchorIso) ?? new Date(), [anchorIso]);
  const weeks = useMemo(() => buildWeeks("month", pageAnchor), [pageAnchor]);
  const byDay = useMemo(() => groupByDayForMonth(birthdays, pageAnchor), [birthdays, pageAnchor]);
  const month = pageAnchor.getMonth();

  return (
    <View className="gap-2">
      {weeks.map((week) => (
        <View className="flex-row" key={toIsoDate(week[0])}>
          {week.map((day) => {
            const outside = day.getMonth() !== month;
            const isToday = isSameDay(day, today);
            const isSelected = !outside && selected !== null && isSameDay(day, selected);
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
                onPress={() => onPick(day)}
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
    </View>
  );
});
