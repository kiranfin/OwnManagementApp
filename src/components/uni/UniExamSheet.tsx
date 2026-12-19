import { useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { formatDayLabel } from "../../utils/todoDates";
import { CreateUniExamInput } from "../../api/uni.api";
import { ExamForm, examFormError, examFormToInput } from "../../utils/uniExamForm";
import { useTokens } from "../../theme/useTokens";
import { CalendarModal } from "../todos/CalendarModal";
import { TimeWheelModal } from "../todos/TimeWheelModal";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { ArrowRight, CalendarDays } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type UniExamSheetProps = {
  /** Where the sheet starts: the exam to edit, or `NEW_EXAM_FORM`. */
  initial: ExamForm;
  onClose: () => void;
  /** Only an existing exam can be removed. */
  onRemove?: () => void;
  onSave: (input: CreateUniExamInput) => void;
  saving: boolean;
  /** The course the exam belongs to. */
  title: string;
};

type TimePicker = "end" | "start" | null;

/** Add an exam or edit one: day, times and place, and for an existing exam also remove it. */
export function UniExamSheet({ initial, onClose, onRemove, onSave, saving, title }: UniExamSheetProps) {
  const tokens = useTokens();
  const [form, setForm] = useState<ExamForm>(initial);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timePicker, setTimePicker] = useState<TimePicker>(null);
  const error = examFormError(form);
  const patch = (changes: Partial<ExamForm>) => setForm((current) => ({ ...current, ...changes }));

  const confirmRemove = () =>
    showAlert("Prüfung entfernen?", `Die Prüfung von „${title}“ verschwindet aus der App. Das Fach bleibt.`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: onRemove, style: "destructive", text: "Entfernen" }
    ]);

  return (
    <BottomSheet onClose={onClose} title={onRemove ? "Prüfung bearbeiten" : "Prüfung hinzufügen"}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <Text className="-mt-2.5" tone="muted" variant="bodyS">
          {title}
        </Text>

        <ListGroup>
          <ListRow icon={CalendarDays} iconTone="green" onPress={() => setCalendarOpen(true)} title="Tag" value={form.date ? formatDayLabel(form.date) : "Wählen"} />
        </ListGroup>

        <View className="flex-row items-center gap-2 rounded-md bg-surface-sunken p-1.5">
          <Pressable accessibilityLabel={`Beginn ${form.startTime}`} accessibilityRole="button" className="h-14 flex-1 justify-center rounded-sm bg-surface px-3.5 active:opacity-70" onPress={() => setTimePicker("start")}>
            <Text tone="muted" variant="caption">
              Von
            </Text>
            <Text tabular variant="h6">
              {form.startTime}
            </Text>
          </Pressable>
          <ArrowRight color={tokens.inkMuted} size={16} />
          <Pressable accessibilityLabel={`Ende ${form.endTime}`} accessibilityRole="button" className="h-14 flex-1 justify-center rounded-sm bg-surface px-3.5 active:opacity-70" onPress={() => setTimePicker("end")}>
            <Text tone="muted" variant="caption">
              Bis
            </Text>
            <Text tabular variant="h6">
              {form.endTime}
            </Text>
          </Pressable>
        </View>

        <Field error={form.date && error ? error : undefined} label="Ort" maxLength={120} onChangeText={(location) => patch({ location })} placeholder="Raum oder Gebäude" value={form.location} />

        <Button block disabled={error !== null} loading={saving} onPress={() => onSave(examFormToInput(form))}>
          {onRemove ? "Speichern" : "Hinzufügen"}
        </Button>
        {onRemove ? (
          <Button block onPress={confirmRemove} variant="danger-text">
            Prüfung entfernen
          </Button>
        ) : null}
      </BottomSheetScrollView>

      <CalendarModal onClose={() => setCalendarOpen(false)} onSelect={(date) => patch({ date })} value={form.date} visible={calendarOpen} />
      <TimeWheelModal onClose={() => setTimePicker(null)} onConfirm={(startTime) => patch({ startTime })} title="Beginn" value={form.startTime} visible={timePicker === "start"} />
      <TimeWheelModal anchor={form.startTime} onClose={() => setTimePicker(null)} onConfirm={(endTime) => patch({ endTime })} title="Ende" value={form.endTime} visible={timePicker === "end"} />
    </BottomSheet>
  );
}
