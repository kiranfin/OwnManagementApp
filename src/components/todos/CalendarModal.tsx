import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

type CalendarModalProps = {
  accent: string;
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

/** Month grid date picker; selecting a day closes it. */
export function CalendarModal({ accent, onClose, onSelect, value, visible }: CalendarModalProps) {
  const colors = useThemeColors();
  const [month, setMonth] = useState(() => parseIsoDate(value) ?? new Date());
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildMonth(month), [month]);

  useEffect(() => {
    if (visible) setMonth(parseIsoDate(value) ?? new Date());
  }, [value, visible]);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.root}>
        <Pressable onPress={onClose} style={styles.backdrop} />
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <Pressable
              accessibilityLabel="Vorheriger Monat"
              onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
              style={[styles.nav, { backgroundColor: colors.input }]}
            >
              <ChevronLeft color={colors.text} size={17} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text }]}>
              {month.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}
            </Text>
            <Pressable
              accessibilityLabel="Nächster Monat"
              onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
              style={[styles.nav, { backgroundColor: colors.input }]}
            >
              <ChevronRight color={colors.text} size={17} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={[styles.weekday, { color: colors.muted }]}>
                {day}
              </Text>
            ))}
            {days.map((day) => {
              const selected = day.iso === value;
              const today = day.iso === todayIso;
              return (
                <Pressable
                  key={day.iso}
                  onPress={() => {
                    onSelect(day.iso);
                    onClose();
                  }}
                  style={[
                    styles.day,
                    { backgroundColor: selected ? accent : today ? `${accent}18` : "transparent", opacity: day.inMonth ? 1 : 0.35 }
                  ]}
                >
                  <Text style={[styles.dayText, { color: selected ? colors.onAccent : today ? accent : colors.text }]}>{day.date.getDate()}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: overlay.scrim
  },
  card: {
    borderRadius: 24,
    elevation: 10,
    padding: 16,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "88%"
  },
  day: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: "14.285%"
  },
  dayText: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14
  },
  nav: {
    alignItems: "center",
    borderRadius: 13,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  root: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  title: {
    fontSize: 17,
    fontFamily: fonts.bold,
    textTransform: "capitalize"
  },
  weekday: {
    fontSize: 11,
    fontFamily: fonts.bold,
    marginBottom: 6,
    textAlign: "center",
    width: "14.285%"
  }
});
