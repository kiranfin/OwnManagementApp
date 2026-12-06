import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowRight, Bell, CalendarDays, CalendarRange, ChevronRight, X } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { PriorityLane } from "../../types";
import { addDays, DAY_MS, formatDayLabel, parseIsoDate, startOfDay, toIsoDate, upcomingWeekend } from "../../utils/todoDates";
import { CalendarModal } from "./CalendarModal";
import { TimeWheelModal } from "./TimeWheelModal";
import { laneColor, laneIcon, laneName, LANES, laneShortName, laneTextColor } from "./lanes";
import { REMINDER_OPTIONS, reminderLabel, TodoDetailForm } from "./todoForm";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

/** Tinted lane badge shown at the top of the create and edit sheets. */
export function LanePill({ lane }: { lane: PriorityLane }) {
  const colors = useThemeColors();
  const accent = laneColor(lane, colors);
  const Icon = laneIcon(lane);

  return (
    <View style={[styles.lanePill, { backgroundColor: `${accent}1F` }]}>
      <Icon color={accent} size={14} strokeWidth={2.2} />
      <Text style={[styles.lanePillText, { color: laneTextColor(lane, colors) }]}>{laneName(lane)}</Text>
    </View>
  );
}

/** Shared body of the create and edit sheets: date chips, time, reminder, lane and notes. */
export function TodoFormFields({ form, onChange }: { form: TodoDetailForm; onChange: (changes: Partial<TodoDetailForm>) => void }) {
  const colors = useThemeColors();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [endCalendarOpen, setEndCalendarOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);
  const accent = laneColor(form.lane, colors);

  const today = startOfDay(new Date());
  const quickDays = [
    { iso: toIsoDate(today), label: "Heute" },
    { iso: toIsoDate(addDays(today, 1)), label: "Morgen" },
    { iso: toIsoDate(upcomingWeekend()), label: "Wochenende" }
  ];
  const customDate = form.startDate && !quickDays.some((day) => day.iso === form.startDate) ? parseIsoDate(form.startDate) : null;

  // Moving the start day moves the end day with it, so a 3 day todo stays 3 days long.
  const changeStartDate = (iso: string) => {
    if (!iso) {
      onChange({ endDate: "", startDate: "" });
      return;
    }
    const from = parseIsoDate(form.startDate);
    const to = parseIsoDate(iso);
    const end = parseIsoDate(form.endDate);
    const shifted = from && to && end ? toIsoDate(addDays(end, Math.round((to.getTime() - from.getTime()) / DAY_MS))) : "";
    onChange({ endDate: shifted, startDate: iso, startTime: form.startTime || "09:00" });
  };

  const changeEndDate = (iso: string) => {
    // Picking the start day (or earlier) means "ends on the same day".
    if (!iso || iso <= form.startDate) {
      onChange({ endDate: "" });
      return;
    }
    onChange({ endDate: iso, endTime: form.endTime || form.startTime || "09:00" });
  };

  const pickDay = (iso: string) => changeStartDate(form.startDate === iso ? "" : iso);
  const endDateDay = form.endDate ? parseIsoDate(form.endDate) : null;

  return (
    <>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.muted }]}>WANN</Text>
        <View style={styles.chips}>
          {quickDays.map((day) => {
            const active = form.startDate === day.iso;
            return (
              <Pressable
                accessibilityState={{ selected: active }}
                key={day.label}
                onPress={() => pickDay(day.iso)}
                style={[styles.chip, { backgroundColor: active ? colors.text : colors.input }]}
              >
                <Text style={[styles.chipText, { color: active ? colors.card : colors.textSoft }]}>{day.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityLabel="Datum wählen"
            onPress={() => setCalendarOpen(true)}
            style={[styles.chip, { backgroundColor: customDate ? colors.text : colors.input }]}
          >
            <CalendarDays color={customDate ? colors.card : colors.textSoft} size={16} />
            {customDate ? <Text style={[styles.chipText, { color: colors.card }]}>{formatDayLabel(customDate)}</Text> : null}
          </Pressable>
        </View>

        {form.startDate ? (
          <View style={[styles.timeCard, { backgroundColor: colors.input }]}>
            <Pressable
              accessibilityLabel={`Startzeit ${form.startTime || "09:00"}`}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                setTimePicker("start");
              }}
              style={({ pressed }) => [styles.timeField, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.timeLabel, { color: colors.muted }]}>Von</Text>
              <Text style={[styles.timeValue, { color: colors.text }]}>{form.startTime || "09:00"}</Text>
            </Pressable>
            <ArrowRight color={colors.muted} size={16} />
            <Pressable
              accessibilityLabel={form.endTime ? `Endzeit ${form.endTime}` : "Endzeit hinzufügen"}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                setTimePicker("end");
              }}
              style={({ pressed }) => [styles.timeField, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.timeLabel, { color: colors.muted }]}>Bis</Text>
              <Text style={[styles.timeValue, { color: form.endTime ? colors.text : colors.muted }]}>{form.endTime || "–"}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={[styles.hint, { color: colors.muted }]}>Kein Datum – erscheint auf Home unter „Wann du Zeit hast“.</Text>
        )}

        {form.startDate ? (
          <Pressable
            accessibilityLabel={endDateDay ? `Endet am ${formatDayLabel(endDateDay)}` : "Enddatum für mehrere Tage wählen"}
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              setEndCalendarOpen(true);
            }}
            style={[styles.reminderRow, { backgroundColor: colors.input }]}
          >
            <View style={[styles.reminderIcon, { backgroundColor: colors.card }]}>
              <CalendarRange color={colors.primary} size={16} />
            </View>
            <Text style={[styles.reminderTitle, { color: colors.text }]}>Endet am</Text>
            <Text style={[styles.reminderValue, { color: endDateDay ? colors.text : colors.muted }]}>
              {endDateDay ? formatDayLabel(endDateDay) : "Am selben Tag"}
            </Text>
            {endDateDay ? (
              <Pressable accessibilityLabel="Enddatum entfernen" hitSlop={10} onPress={() => onChange({ endDate: "" })}>
                <X color={colors.muted} size={16} />
              </Pressable>
            ) : (
              <ChevronRight color={colors.muted} size={16} />
            )}
          </Pressable>
        ) : null}
      </View>

      {form.startDate ? (
        <View style={styles.section}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReminderOpen((value) => !value)}
            style={[styles.reminderRow, { backgroundColor: colors.input }]}
          >
            <View style={[styles.reminderIcon, { backgroundColor: colors.card }]}>
              <Bell color={colors.primary} size={16} />
            </View>
            <Text style={[styles.reminderTitle, { color: colors.text }]}>Erinnerung</Text>
            <Text style={[styles.reminderValue, { color: colors.muted }]}>{reminderLabel(form.reminderOffset)}</Text>
            <View style={{ transform: [{ rotate: reminderOpen ? "90deg" : "0deg" }] }}>
              <ChevronRight color={colors.muted} size={16} />
            </View>
          </Pressable>
          {reminderOpen ? (
            <View style={styles.chips}>
              {REMINDER_OPTIONS.map((option) => {
                const active = form.reminderOffset === option.value;
                return (
                  <Pressable
                    key={option.label}
                    onPress={() => {
                      onChange({ reminderOffset: option.value });
                      setReminderOpen(false);
                    }}
                    style={[styles.chip, { backgroundColor: active ? colors.text : colors.input }]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.card : colors.textSoft }]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.muted }]}>LANE</Text>
        <View style={[styles.segment, { backgroundColor: colors.input }]}>
          {LANES.map((item) => {
            const active = form.lane === item;
            const Icon = laneIcon(item);
            return (
              <Pressable
                accessibilityState={{ selected: active }}
                key={item}
                onPress={() => onChange({ lane: item })}
                style={[styles.segmentItem, active && [styles.segmentActive, { backgroundColor: colors.card }]]}
              >
                <Icon color={laneColor(item, colors)} size={14} strokeWidth={2.2} />
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? laneTextColor(item, colors) : colors.textSoft, fontFamily: fonts.bold }
                  ]}
                >
                  {laneShortName(item)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.muted }]}>NOTIZEN</Text>
        <TextInput
          accessibilityLabel="Notizen"
          multiline
          onChangeText={(description) => onChange({ description })}
          placeholder="Notizen hinzufügen…"
          placeholderTextColor={colors.muted}
          style={[styles.notes, { backgroundColor: colors.input, color: colors.text }]}
          textAlignVertical="top"
          value={form.description}
        />
      </View>

      <CalendarModal
        accent={accent}
        onClose={() => setCalendarOpen(false)}
        onSelect={changeStartDate}
        value={form.startDate}
        visible={calendarOpen}
      />

      <CalendarModal
        accent={accent}
        onClose={() => setEndCalendarOpen(false)}
        onSelect={changeEndDate}
        value={form.endDate || form.startDate}
        visible={endCalendarOpen}
      />

      <TimeWheelModal
        onClose={() => setTimePicker(null)}
        onConfirm={(startTime) => onChange({ startTime })}
        title="Startzeit"
        value={form.startTime}
        visible={timePicker === "start"}
      />
      <TimeWheelModal
        anchor={form.startTime || "09:00"}
        onClear={() => onChange({ endDate: "", endTime: "" })}
        onClose={() => setTimePicker(null)}
        onConfirm={(endTime) => onChange({ endTime })}
        title="Endzeit"
        value={form.endTime}
        visible={timePicker === "end"}
      />
    </>
  );
}

/** Layout shared by both sheets so they line up exactly. */
export const todoSheetStyles = StyleSheet.create({
  bottomButton: {
    alignItems: "center",
    borderRadius: 18,
    flexDirection: "row",
    gap: 8,
    height: 54,
    justifyContent: "center"
  },
  bottomButtonText: {
    fontSize: 15,
    fontFamily: fonts.bold
  },
  content: {
    gap: 18,
    paddingBottom: 24,
    paddingHorizontal: 20
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  title: {
    flex: 1,
    fontSize: 23,
    fontFamily: fonts.bold,
    lineHeight: 29,
    paddingBottom: 0,
    paddingTop: 0
  },
  titleCheck: {
    marginTop: 1
  },
  titleRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12
  },
  topActions: {
    flexDirection: "row",
    gap: 8
  },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  }
});

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 6,
    height: 38,
    justifyContent: "center",
    minWidth: 44,
    paddingHorizontal: 14
  },
  chipText: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  hint: {
    fontSize: 13,
    fontFamily: fonts.medium
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 0.5
  },
  lanePill: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 34,
    paddingHorizontal: 12
  },
  lanePillText: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  notes: {
    borderRadius: 16,
    fontSize: 14,
    fontFamily: fonts.medium,
    lineHeight: 20,
    minHeight: 88,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  reminderIcon: {
    alignItems: "center",
    borderRadius: 10,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  reminderRow: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    height: 52,
    paddingHorizontal: 12
  },
  reminderTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  reminderValue: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  section: {
    gap: 10
  },
  segment: {
    borderRadius: 14,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  segmentActive: {
    elevation: 1,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 3
  },
  segmentItem: {
    alignItems: "center",
    borderRadius: 11,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    height: 40,
    justifyContent: "center"
  },
  segmentText: {
    fontSize: 13
  },
  timeCard: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    padding: 6
  },
  timeField: {
    borderRadius: 12,
    flex: 1,
    height: 52,
    justifyContent: "center",
    paddingHorizontal: 14
  },
  timeLabel: {
    fontSize: 11,
    fontFamily: fonts.semibold
  },
  timeValue: {
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.bold
  }
});
