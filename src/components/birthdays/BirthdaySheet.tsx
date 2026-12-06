import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius } from "../../theme/tokens";
import { Birthday } from "../../types";
import { formatBirthdayDate, turningAge } from "../../utils/birthdays";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Field } from "../ui/Field";
import { Calendar } from "../ui/icons";
import { Button } from "../ui/Button";
import { BirthdayDateValue, BirthdayWheelModal } from "./BirthdayWheelModal";
import { fonts } from "../../theme/fonts";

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
  const colors = useThemeColors();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState<BirthdayDateValue>(defaultDate);
  const [wheelOpen, setWheelOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(birthday?.name ?? "");
    setNote(birthday?.note ?? "");
    setDate(birthday ? { day: birthday.day, month: birthday.month, year: birthday.year } : defaultDate());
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
        <BottomSheetScrollView contentContainerStyle={styles.content}>
          {editing && age !== null ? (
            <Text style={[styles.meta, { color: colors.muted }]}>Wird {age}</Text>
          ) : null}

          <Field
            autoCapitalize="words"
            label="Name"
            maxLength={80}
            onChangeText={setName}
            placeholder="Name"
            returnKeyType="done"
            value={name}
          />

          <View style={[styles.group, { backgroundColor: colors.input }]}>
            <Pressable
              accessibilityLabel="Datum wählen"
              accessibilityRole="button"
              onPress={() => setWheelOpen(true)}
              style={({ pressed }) => [styles.dateRow, pressed && styles.pressed]}
            >
              <Calendar color={colors.muted} size={18} />
              <Text style={[styles.dateLabel, { color: colors.text }]}>Geburtstag</Text>
              <Text style={[styles.dateValue, { color: colors.accentText }]}>{formatBirthdayDate(date)}</Text>
            </Pressable>
          </View>

          <Field
            label="Notiz"
            maxLength={500}
            multiline
            onChangeText={setNote}
            placeholder="Geschenkidee, Hinweis ..."
            style={styles.noteInput}
            value={note}
          />

          <View style={styles.actions}>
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

const styles = StyleSheet.create({
  actions: {
    gap: 10
  },
  content: {
    gap: 18,
    paddingBottom: 28,
    paddingHorizontal: 20
  },
  dateLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.medium
  },
  dateRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52
  },
  dateValue: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  group: {
    borderRadius: radius.md,
    paddingHorizontal: 14
  },
  meta: {
    fontSize: 13,
    fontFamily: fonts.medium,
    marginTop: -10
  },
  noteInput: {
    minHeight: 72
  },
  pressed: {
    opacity: 0.6
  }
});
