import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Birthday } from "../../types";
import { buildWeeks, rangeTitle, shiftAnchor, startOfMonth, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { groupByDayForMonth, MONTH_NAMES, namesWithAge } from "../../utils/birthdays";
import { startOfDay, toIsoDate } from "../../utils/todoDates";
import { Card } from "../ui/Card";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { SwipePager, SwipePagerHandle } from "../ui/SwipePager";
import { Text } from "../ui/Text";
import { BirthdayMonthPage } from "./BirthdayMonthPage";

type BirthdayCalendarProps = {
  birthdays: Birthday[];
};

/** Month grid: birthday days are soft red discs, today is the accent disc. Tapping a day lists the names below, swiping changes the month. */
export function BirthdayCalendar({ birthdays }: BirthdayCalendarProps) {
  const tokens = useTokens();
  const today = useMemo(() => startOfDay(new Date()), []);
  const [anchor, setAnchor] = useState(() => startOfMonth(today));
  const [selected, setSelected] = useState(today);
  const pager = useRef<SwipePagerHandle>(null);

  const weeks = useMemo(() => buildWeeks("month", anchor), [anchor]);
  const byDay = useMemo(() => groupByDayForMonth(birthdays, anchor), [birthdays, anchor]);
  const month = anchor.getMonth();

  const shiftMonth = useCallback(
    (direction: -1 | 1) => {
      const next = shiftAnchor("month", anchor, direction);
      setAnchor(next);
      setSelected(next.getMonth() === today.getMonth() && next.getFullYear() === today.getFullYear() ? today : next);
    },
    [anchor, today]
  );

  const selectedBirthdays = selected.getMonth() === month ? (byDay.get(toIsoDate(selected)) ?? []) : [];
  const selectedLabel = `${selected.getDate()}. ${MONTH_NAMES[selected.getMonth()]}`;

  return (
    <Card className="gap-2 px-3 pb-3.5 pt-3">
      <View className="flex-row items-center justify-between">
        <Pressable accessibilityLabel="Vorheriger Monat" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => pager.current?.go(-1)}>
          <ChevronLeft color={tokens.inkSoft} size={20} />
        </Pressable>
        <Text variant="h5">{rangeTitle("month", weeks, anchor)}</Text>
        <Pressable accessibilityLabel="Nächster Monat" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => pager.current?.go(1)}>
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

      <SwipePager
        onShift={shiftMonth}
        pageKey={toIsoDate(anchor)}
        ref={pager}
        renderPage={(offset) => <BirthdayMonthPage anchor={anchor} birthdays={birthdays} offset={offset} onPick={setSelected} selected={offset === 0 ? selected : null} today={today} />}
      />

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
