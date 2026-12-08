import { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { Birthday } from "../../types";
import { formatBirthdayDate, turningAge } from "../../utils/birthdays";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Calendar } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { BirthdayDateValue, BirthdayWheelModal } from "./BirthdayWheelModal";

export type BirthdaySaveInput = {
  day: number;
  month: number;
  name: string;
  note: string | null;
  year: number | null;
};

type BirthdaySheetProps = {
  /** The birthday to edit, or null to create a new one. */
  birthday: Birthday | null;
  onClose: () => void;
  onDelete: (birthday: Birthday) => void;
  /** `birthday` is the one being edited, null when creating. Year and note are null when empty. */
  onSave: (input: BirthdaySaveInput, birthday: Birthday | null) => void;
  saving: boolean;
  visible: boolean;
};

function defaultDate(): BirthdayDateValue {
  const today = new Date();
  return { day: today.getDate(), month: today.getMonth() + 1, year: null };
}

/** Bottom sheet to add or edit a birthday. */
export function BirthdaySheet({ birthday, onClose, onDelete, onSave, saving, visible }: BirthdaySheetProps) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState<BirthdayDateValue>(defaultDate);
  const [wheelOpen, setWheelOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(birthday?.name ?? "");
    setNote(birthday?.note ?? "");
    setDate(birthday ? { day: birthday.day, month: birthday.month, year: birthday.year } : defaultDate());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the sheet opens (or shows another entry), not on every refetch
  }, [visible, birthday?.id]);

  const trimmedName = name.trim();
  const editing = Boolean(birthday);
  const age = birthday ? turningAge(birthday) : null;

  const save = () => {
    if (!trimmedName) {
      Alert.alert("Name fehlt", "Bitte gib einen Namen ein.");
      return;
    }

    onSave({ day: date.day, month: date.month, name: trimmedName, note: note.trim() || null, year: date.year }, birthday);
  };

  const confirmDelete = () => {
    if (!birthday) return;
    Alert.alert("Geburtstag löschen?", `„${birthday.name}“ wird endgültig gelöscht.`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => onDelete(birthday), style: "destructive", text: "Löschen" }
    ]);
  };

  return (
    <>
      <BottomSheet onClose={onClose} title={editing ? "Geburtstag bearbeiten" : "Geburtstag hinzufügen"} visible={visible}>
        <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
          {editing && age !== null ? (
            <Text className="-mt-2.5" tone="muted" variant="bodyS">
              Wird {age}
            </Text>
          ) : null}

          <Field autoCapitalize="words" label="Name" maxLength={80} onChangeText={setName} placeholder="Name" returnKeyType="done" value={name} />

          <ListGroup>
            <ListRow icon={Calendar} iconTone="red" onPress={() => setWheelOpen(true)} title="Geburtstag" value={formatBirthdayDate(date)} />
          </ListGroup>

          <Field label="Notiz" maxLength={500} multiline onChangeText={setNote} placeholder="Geschenkidee, Hinweis" value={note} />

          <View className="gap-2.5">
            <Button loading={saving} onPress={save}>
              Speichern
            </Button>
            {editing ? (
              <Button disabled={saving} onPress={confirmDelete} variant="danger-soft">
                Löschen
              </Button>
            ) : null}
          </View>
        </BottomSheetScrollView>
      </BottomSheet>

      <BirthdayWheelModal onClose={() => setWheelOpen(false)} onConfirm={setDate} value={date} visible={visible && wheelOpen} />
    </>
  );
}
