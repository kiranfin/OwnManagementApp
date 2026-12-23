import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { HouseholdMember, PersonRef } from "../../types";
import { addDays, formatDayLabel, parseIsoDate, startOfDay, toIsoDate } from "../../utils/todoDates";
import { CalendarModal } from "../todos/CalendarModal";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { CalendarDays, Minus, Plus } from "../ui/icons";
import { digitsOnly, Input } from "../ui/Input";
import { Text } from "../ui/Text";
import {
  isRecurrenceActive,
  normalizeTime,
  pickRecurrence,
  recurrenceOptions,
  RoutineForm,
  startOfNextMonth,
  timePresets
} from "./householdForm";
import { RoutineIconPicker } from "./RoutineIconPicker";
import { AssignmentField } from "./AssignmentField";
import { CompletionHistory } from "./CompletionHistory";
import { SharedSwitch } from "./SharedSwitch";

/** A routine can be assigned to one of two people, so the choice only exists in a household of two. */
const MEMBERS_TO_CHOOSE = 2;

type CreateTaskSheetProps = {
  form: RoutineForm;
  loading: boolean;
  onChange: (form: RoutineForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  /** The task being edited, for its history. Left out when creating. */
  historyTaskId?: string;
  /** Who has the turn now, for the hint of Abwechselnd. */
  holder?: PersonRef | null;
  /** The two household members, which turns on the "Zuständig" choice. Empty when there is nobody to choose. */
  members?: HouseholdMember[];
  /** Shows the "Geteilt" switch. True while the user is in a household. */
  showShared?: boolean;
  sheetTitle?: string;
  submitLabel?: string;
  visible: boolean;
};

function IntervalStepper({ form, onChange }: { form: RoutineForm; onChange: (form: RoutineForm) => void }) {
  const tokens = useTokens();

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Alle wie viele Tage?
      </Text>
      <View className="h-12 flex-row items-center rounded-sm bg-surface-sunken px-1">
        <Pressable
          accessibilityLabel="Ein Tag weniger"
          className="size-11 items-center justify-center rounded-sm"
          onPress={() => onChange({ ...form, interval: `${Math.max(1, Number(form.interval || 1) - 1)}` })}
        >
          <Minus color={tokens.ink} size={18} />
        </Pressable>
        <Input
          accessibilityLabel="Anzahl Tage"
          className="flex-1 text-center text-lg font-semibold text-ink"
          keyboardType="number-pad"
          format={digitsOnly}
          onChangeText={(interval) => onChange({ ...form, interval })}
          value={form.interval}
        />
        <Pressable
          accessibilityLabel="Ein Tag mehr"
          className="size-11 items-center justify-center rounded-sm"
          onPress={() => onChange({ ...form, interval: `${Number(form.interval || 0) + 1}` })}
        >
          <Plus color={tokens.ink} size={18} />
        </Pressable>
      </View>
    </View>
  );
}

/** Sheet to create or edit a routine: name, symbol, interval, first reminder and clock time. */
export function CreateTaskSheet({
  form,
  loading,
  onChange,
  onClose,
  onSubmit,
  sheetTitle = "Neue Routine",
  historyTaskId,
  holder = null,
  members = [],
  showShared = false,
  submitLabel = "Routine anlegen",
  visible
}: CreateTaskSheetProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = startOfDay(new Date());
  const startChips = [
    { iso: "", label: "Automatisch" },
    { iso: toIsoDate(addDays(today, 1)), label: "Morgen" },
    { iso: toIsoDate(startOfNextMonth()), label: "Nächster Monat" }
  ];
  const customStart = form.startDate && !startChips.some((chip) => chip.iso === form.startDate) ? parseIsoDate(form.startDate) : null;
  const customInterval = form.recurrenceType === "CUSTOM_INTERVAL";
  const canSubmit = form.title.trim().length > 0 && (!customInterval || Number(form.interval) > 0);
  const startDate = form.startDate ? parseIsoDate(form.startDate) : null;

  return (
    <BottomSheet onClose={onClose} title={sheetTitle} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20 }}>
        <Field autoFocus label="Name" onChangeText={(title) => onChange({ ...form, title })} placeholder="z. B. Fenster putzen" value={form.title} />

        <RoutineIconPicker icon={form.icon} onChange={(icon) => onChange({ ...form, icon })} />

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Zeitintervall
          </Text>
          <ChipRow>
            {recurrenceOptions.map((option) => (
              <Chip
                active={isRecurrenceActive(form, option.key, option.value)}
                key={option.key}
                label={option.label}
                onPress={() => onChange(pickRecurrence(form, option))}
              />
            ))}
          </ChipRow>
        </View>

        {customInterval ? <IntervalStepper form={form} onChange={onChange} /> : null}

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Erste Erinnerung
          </Text>
          <ChipRow>
            {startChips.map((chip) => (
              <Chip active={form.startDate === chip.iso} key={chip.label} label={chip.label} onPress={() => onChange({ ...form, startDate: chip.iso })} />
            ))}
            <Chip active={Boolean(customStart)} icon={CalendarDays} label={customStart ? formatDayLabel(customStart) : "Datum wählen"} onPress={() => setCalendarOpen(true)} />
          </ChipRow>
          <Text tone="muted" variant="bodyS">
            {startDate ? `Die Aufgabe wird erst am ${formatDayLabel(startDate)} fällig.` : "Ohne Datum wird sie beim nächsten Erreichen der Uhrzeit fällig."}
          </Text>
        </View>

        <CalendarModal onClose={() => setCalendarOpen(false)} onSelect={(iso) => onChange({ ...form, startDate: iso })} value={form.startDate} visible={calendarOpen} />

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Uhrzeit
          </Text>
          <ChipRow>
            {timePresets.map((time) => (
              <Chip active={normalizeTime(form.time) === time} key={time} label={time} onPress={() => onChange({ ...form, time })} />
            ))}
          </ChipRow>
          <Field
            keyboardType="number-pad"
            label="Eigene Uhrzeit"
            maxLength={5}
            onBlur={() => onChange({ ...form, time: normalizeTime(form.time) })}
            onChangeText={(time) => onChange({ ...form, time })}
            placeholder="08:00"
            value={form.time}
          />
        </View>

        {showShared ? <SharedSwitch onChange={(shared) => onChange({ ...form, shared })} subject="diese Routine" value={form.shared} /> : null}

        {showShared && form.shared && members.length === MEMBERS_TO_CHOOSE ? (
          <AssignmentField holder={holder} members={members} onChange={(assignment) => onChange({ ...form, assignment })} value={form.assignment} />
        ) : null}

        {historyTaskId ? <CompletionHistory taskId={historyTaskId} /> : null}

        <Button block disabled={!canSubmit} loading={loading} onPress={onSubmit}>
          {submitLabel}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
