import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { Birthday } from "../../types";
import { buildWeeks, rangeTitle, shiftAnchor, startOfMonth, WEEKDAY_LABELS } from "../../utils/calendarGrid";
import { groupByDayForMonth, MONTH_NAMES, namesWithAge } from "../../utils/birthdays";
import { isSameDay, startOfDay, toIsoDate } from "../../utils/todoDates";
import { Card } from "../ui/Card";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { useTokens } from "../../theme/useTokens";
import { fonts } from "../../theme/fonts";

type BirthdayCalendarProps = {
  birthdays: Birthday[];
};

/** Compact month grid with a dot on days that have birthdays. Tapping a day lists the names below. */
export function BirthdayCalendar({ birthdays }: BirthdayCalendarProps) {
  const colors = useThemeColors();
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
    <Card style={styles.card}>
      <View style={styles.nav}>
        <Pressable accessibilityLabel="Vorheriger Monat" hitSlop={4} onPress={() => shiftMonth(-1)} style={styles.navButton}>
          <ChevronLeft color={colors.textSoft} size={20} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{rangeTitle("month", weeks, anchor)}</Text>
        <Pressable accessibilityLabel="Nächster Monat" hitSlop={4} onPress={() => shiftMonth(1)} style={styles.navButton}>
          <ChevronRight color={colors.textSoft} size={20} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAY_LABELS.map((label) => (
          <Text key={label} style={[styles.weekday, { color: colors.muted }]}>
            {label}
          </Text>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={toIsoDate(week[0])} style={styles.weekRow}>
          {week.map((day) => {
            const outside = day.getMonth() !== month;
            const isToday = isSameDay(day, today);
            const isSelected = !outside && isSameDay(day, selected);
            const hasBirthday = !outside && byDay.has(toIsoDate(day));

            return (
              <Pressable
                accessibilityLabel={outside ? undefined : `${day.getDate()}. ${MONTH_NAMES[month]}`}
                disabled={outside}
                key={toIsoDate(day)}
                onPress={() => setSelected(day)}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isToday && { backgroundColor: colors.primary },
                    !isToday && isSelected && { backgroundColor: colors.accentSoft }
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: outside ? colors.muted : colors.text, opacity: outside ? 0.45 : 1 },
                      isToday && styles.todayText,
                      isToday && { color: colors.onAccent },
                      !isToday && isSelected && { color: colors.accentText, fontFamily: fonts.bold }
                    ]}
                  >
                    {day.getDate()}
                  </Text>
                </View>
                <View style={[styles.dot, { backgroundColor: hasBirthday ? tokens.tagRedText : "transparent" }]} />
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={[styles.detail, { borderColor: colors.border }]}>
        {selectedBirthdays.length ? (
          <>
            <View style={[styles.detailDot, { backgroundColor: tokens.tagRedText }]} />
            <Text style={[styles.detailText, { color: colors.textSoft }]}>
              <Text style={[styles.detailDate, { color: colors.text }]}>{selectedLabel}: </Text>
              {namesWithAge(selectedBirthdays, selected)}
            </Text>
          </>
        ) : (
          <Text style={[styles.detailText, { color: colors.muted }]}>Keine Geburtstage am {selectedLabel}</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    paddingBottom: 14,
    paddingHorizontal: 12,
    paddingTop: 12
  },
  cell: {
    alignItems: "center",
    flex: 1,
    gap: 2,
    height: 42,
    justifyContent: "center"
  },
  dayCircle: {
    alignItems: "center",
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  dayText: {
    fontSize: 14,
    fontFamily: fonts.medium
  },
  detail: {
    alignItems: "center",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingTop: 10
  },
  detailDate: {
    fontFamily: fonts.semibold
  },
  detailDot: {
    borderRadius: 999,
    height: 6,
    width: 6
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    fontFamily: fonts.medium
  },
  dot: {
    borderRadius: 999,
    height: 5,
    width: 5
  },
  nav: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  navButton: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
  },
  title: {
    fontSize: 17,
    fontFamily: fonts.bold
  },
  todayText: {
    fontFamily: fonts.bold
  },
  weekRow: {
    flexDirection: "row"
  },
  weekday: {
    flex: 1,
    fontSize: 12,
    fontFamily: fonts.semibold,
    paddingBottom: 4,
    textAlign: "center"
  }
});
