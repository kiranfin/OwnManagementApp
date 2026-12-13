import { useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { PriorityLane } from "../../types";
import { addDays, DAY_MS, formatDayLabel, parseIsoDate, startOfDay, toIsoDate, upcomingWeekend } from "../../utils/todoDates";
import { useTokens } from "../../theme/useTokens";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { ArrowRight, Bell, CalendarDays, CalendarRange, Repeat, X } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { CalendarModal } from "./CalendarModal";
import { laneIcon, laneName, LANES, laneShortName } from "./lanes";
import { repeatLabel } from "./recurrence";
import { RepeatSheet } from "./RepeatSheet";
import { REMINDER_OPTIONS, reminderLabel, TodoDetailForm } from "./todoForm";
import { TimeWheelModal } from "./TimeWheelModal";

const lanePillClasses: Record<PriorityLane, { box: string; tone: "accent" | "warning" | "success" }> = {
  MAIN: { box: "bg-accent-soft", tone: "accent" },
  SIDE: { box: "bg-warning-soft", tone: "warning" },
  UNI_WORK: { box: "bg-success-soft", tone: "success" }
};

/** Tinted lane badge shown at the top of the create and edit sheets. */
export function LanePill({ lane }: { lane: PriorityLane }) {
  const tokens = useTokens();
  const Icon = laneIcon(lane);
  const classes = lanePillClasses[lane];
  const iconColor = lane === "MAIN" ? tokens.accentText : lane === "SIDE" ? tokens.warningText : tokens.successText;

  return (
    <View className={`h-8 flex-row items-center gap-1.5 rounded-full px-3 ${classes.box}`}>
      <Icon color={iconColor} size={14} />
      <Text tone={classes.tone} variant="labelS">
        {laneName(lane)}
      </Text>
    </View>
  );
}

/** Shared body of the create and edit sheets: date chips, time, end, reminder, repeat, lane and notes. */
export function TodoFormFields({ form, onChange }: { form: TodoDetailForm; onChange: (changes: Partial<TodoDetailForm>) => void }) {
  const tokens = useTokens();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [endCalendarOpen, setEndCalendarOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);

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
  const openTimePicker = (which: "start" | "end") => {
    Keyboard.dismiss();
    setTimePicker(which);
  };

  return (
    <>
      <View className="gap-2.5">
        <Text tone="soft" variant="labelS">
          Wann
        </Text>
        <ChipRow>
          {quickDays.map((day) => (
            <Chip active={form.startDate === day.iso} key={day.label} label={day.label} onPress={() => pickDay(day.iso)} />
          ))}
          <Chip active={Boolean(customDate)} icon={CalendarDays} label={customDate ? formatDayLabel(customDate) : "Datum"} onPress={() => setCalendarOpen(true)} />
        </ChipRow>

        {form.startDate ? (
          <View className="flex-row items-center gap-2 rounded-md bg-surface-sunken p-1.5">
            <Pressable
              accessibilityLabel={`Startzeit ${form.startTime || "09:00"}`}
              accessibilityRole="button"
              className="h-14 flex-1 justify-center rounded-sm bg-surface px-3.5 active:opacity-70"
              onPress={() => openTimePicker("start")}
            >
              <Text tone="muted" variant="caption">
                Von
              </Text>
              <Text tabular variant="h6">
                {form.startTime || "09:00"}
              </Text>
            </Pressable>
            <ArrowRight color={tokens.inkMuted} size={16} />
            <Pressable
              accessibilityLabel={form.endTime ? `Endzeit ${form.endTime}` : "Endzeit hinzufügen"}
              accessibilityRole="button"
              className="h-14 flex-1 justify-center rounded-sm bg-surface px-3.5 active:opacity-70"
              onPress={() => openTimePicker("end")}
            >
              <Text tone="muted" variant="caption">
                Bis
              </Text>
              <Text tabular tone={form.endTime ? "ink" : "muted"} variant="h6">
                {form.endTime || "Offen"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text tone="muted" variant="bodyS">
            Ohne Datum erscheint das Todo auf Heute unter „Wann du Zeit hast“. Zum Wiederholen braucht es ein Datum.
          </Text>
        )}
      </View>

      {form.startDate ? (
        <View className="gap-2.5">
          <ListGroup>
            <ListRow
              icon={CalendarRange}
              iconTone="accent"
              onPress={() => {
                Keyboard.dismiss();
                setEndCalendarOpen(true);
              }}
              right={
                endDateDay ? (
                  <Pressable accessibilityLabel="Enddatum entfernen" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => onChange({ endDate: "" })}>
                    <X color={tokens.inkMuted} size={16} />
                  </Pressable>
                ) : null
              }
              title="Endet am"
              value={endDateDay ? formatDayLabel(endDateDay) : "Am selben Tag"}
            />
            <ListRow icon={Bell} iconTone="accent" onPress={() => setReminderOpen((value) => !value)} title="Erinnerung" value={reminderLabel(form.reminderOffset)} />
            <ListRow
              icon={Repeat}
              iconTone="accent"
              onPress={() => {
                Keyboard.dismiss();
                setRepeatOpen(true);
              }}
              subtitle={form.repeat.type ? repeatLabel(form.repeat, form.startDate) : undefined}
              title="Wiederholen"
              value={form.repeat.type ? undefined : "Nie"}
            />
          </ListGroup>
          {reminderOpen ? (
            <ChipRow>
              {REMINDER_OPTIONS.map((option) => (
                <Chip
                  active={form.reminderOffset === option.value}
                  key={option.label}
                  label={option.label}
                  onPress={() => {
                    onChange({ reminderOffset: option.value });
                    setReminderOpen(false);
                  }}
                />
              ))}
            </ChipRow>
          ) : null}
        </View>
      ) : null}

      <View className="gap-2.5">
        <Text tone="soft" variant="labelS">
          Lane
        </Text>
        <Segmented
          onChange={(lane) => onChange({ lane })}
          options={LANES.map((lane) => ({ icon: laneIcon(lane), label: laneShortName(lane), value: lane }))}
          value={form.lane}
        />
      </View>

      <Field label="Notizen" multiline onChangeText={(description) => onChange({ description })} placeholder="Notizen hinzufügen" value={form.description} />

      <CalendarModal onClose={() => setCalendarOpen(false)} onSelect={changeStartDate} value={form.startDate} visible={calendarOpen} />
      <CalendarModal onClose={() => setEndCalendarOpen(false)} onSelect={changeEndDate} value={form.endDate || form.startDate} visible={endCalendarOpen} />

      <RepeatSheet
        onClose={() => setRepeatOpen(false)}
        onConfirm={(repeat) => {
          onChange({ repeat });
          setRepeatOpen(false);
        }}
        startDate={form.startDate}
        value={form.repeat}
        visible={repeatOpen}
      />

      <TimeWheelModal onClose={() => setTimePicker(null)} onConfirm={(startTime) => onChange({ startTime })} title="Startzeit" value={form.startTime} visible={timePicker === "start"} />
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
