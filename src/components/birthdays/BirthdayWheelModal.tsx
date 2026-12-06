import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { daysInBirthdayMonth, MONTH_NAMES } from "../../utils/birthdays";
import { Wheel } from "../todos/TimeWheelModal";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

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
  const colors = useThemeColors();
  const [day, setDay] = useState(value.day);
  const [month, setMonth] = useState(value.month);
  const [year, setYear] = useState(value.year ?? UNKNOWN_YEAR);

  useEffect(() => {
    if (!visible) return;
    setDay(value.day);
    setMonth(value.month);
    setYear(value.year ?? UNKNOWN_YEAR);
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
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.root}>
        <Pressable accessibilityLabel="Schließen" onPress={onClose} style={styles.backdrop} />
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.title, { color: colors.text }]}>Geburtstag</Text>

          <View style={styles.labels}>
            <Text style={[styles.label, { color: colors.muted, width: 60 }]}>Tag</Text>
            <Text style={[styles.label, { color: colors.muted, width: 108 }]}>Monat</Text>
            <Text style={[styles.label, { color: colors.muted, width: 96 }]}>Jahr</Text>
          </View>

          <View style={styles.wheels}>
            {/* The key remounts the day wheel when the month length changes so its scroll position follows. */}
            <Wheel
              formatLabel={formatDay}
              key={`day-${dayCount}`}
              onChange={setDay}
              value={clampedDay}
              values={days}
              width={60}
            />
            <Wheel formatLabel={formatMonth} onChange={setMonth} value={month} values={months} width={108} />
            <Wheel formatLabel={formatYear} onChange={setYear} value={year} values={years} width={96} />
          </View>

          <Text style={[styles.hint, { color: colors.muted }]}>
            Das Jahr ist optional. Ohne Jahr wird kein Alter angezeigt.
          </Text>

          <View style={[styles.footer, { borderColor: colors.border }]}>
            <Pressable onPress={onClose} style={[styles.footerButton, { backgroundColor: colors.input }]}>
              <Text style={[styles.footerText, { color: colors.muted }]}>Abbrechen</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onConfirm({ day: clampedDay, month, year: year === UNKNOWN_YEAR ? null : year });
                onClose();
              }}
              style={[styles.footerButton, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.footerText, { color: colors.onAccent }]}>Fertig</Text>
            </Pressable>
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
    gap: 14,
    padding: 16,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "88%"
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 10,
    paddingTop: 12
  },
  footerButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    height: 44,
    justifyContent: "center"
  },
  footerText: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  hint: {
    fontSize: 12,
    fontFamily: fonts.medium,
    textAlign: "center"
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    letterSpacing: 0.7,
    textAlign: "center",
    textTransform: "uppercase"
  },
  labels: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center"
  },
  root: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  title: {
    fontSize: 17,
    fontFamily: fonts.bold,
    textAlign: "center"
  },
  wheels: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center"
  }
});
