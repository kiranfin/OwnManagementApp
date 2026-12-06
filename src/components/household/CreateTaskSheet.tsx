import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { addDays, formatDayLabel, parseIsoDate, startOfDay, toIsoDate } from "../../utils/todoDates";
import { CalendarModal } from "../todos/CalendarModal";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { CalendarDays, Minus, Plus } from "../ui/icons";
import { Text } from "../ui/Text";
import { HouseholdIcon, householdEmojiIconOptions, householdLucideIconOptions, normalizeHouseholdIcon } from "./HouseholdIcon";
import {
  isRecurrenceActive,
  normalizeTime,
  pickRecurrence,
  recurrenceOptions,
  RoutineForm,
  startOfNextMonth,
  timePresets
} from "./householdForm";

type CreateTaskSheetProps = {
  form: RoutineForm;
  loading: boolean;
  onChange: (form: RoutineForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  sheetTitle?: string;
  submitLabel?: string;
  visible: boolean;
};

function IconPicker({ form, onChange }: { form: RoutineForm; onChange: (form: RoutineForm) => void }) {
  const tokens = useTokens();
  const selected = normalizeHouseholdIcon(form.icon);

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Symbol
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {householdLucideIconOptions.map((option) => {
          const active = selected === option.key;
          return (
            <Pressable
              accessibilityLabel={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className={`size-11 items-center justify-center rounded-sm ${active ? "border-2 border-accent bg-accent-soft" : "bg-surface-sunken"}`}
              key={option.key}
              onPress={() => onChange({ ...form, icon: option.key })}
            >
              <HouseholdIcon color={active ? tokens.accentText : tokens.inkSoft} icon={option.key} size={20} />
            </Pressable>
          );
        })}
        {householdEmojiIconOptions.map((emoji, index) => {
          const active = selected === emoji;
          return (
            <Pressable
              accessibilityLabel={`Emoji ${emoji}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className={`size-11 items-center justify-center rounded-sm ${active ? "border-2 border-accent bg-accent-soft" : "bg-surface-sunken"}`}
              key={`${emoji}-${index}`}
              onPress={() => onChange({ ...form, icon: emoji })}
            >
              <Text variant="bodyL">{emoji}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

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
        <TextInput
          accessibilityLabel="Anzahl Tage"
          className="flex-1 text-center text-lg font-semibold text-ink"
          keyboardType="number-pad"
          onChangeText={(interval) => onChange({ ...form, interval: interval.replace(/\D/g, "") })}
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
  submitLabel = "Routine anlegen",
  visible
}: CreateTaskSheetProps) {
  const tokens = useTokens();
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

        <IconPicker form={form} onChange={onChange} />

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

        <CalendarModal accent={tokens.accent} onClose={() => setCalendarOpen(false)} onSelect={(iso) => onChange({ ...form, startDate: iso })} value={form.startDate} visible={calendarOpen} />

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

        <Button block disabled={!canSubmit} loading={loading} onPress={onSubmit}>
          {submitLabel}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
