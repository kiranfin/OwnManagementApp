import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { userErrorMessage } from "../../utils/errors";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Text } from "../ui/Text";

const NAME_MAX_LENGTH = 40;

type DisplayNameSheetProps = { onClose: () => void; visible: boolean };

/** The name the other household member sees on shared routines and items. */
export function DisplayNameSheet({ onClose, visible }: DisplayNameSheetProps) {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) setName(user?.displayName ?? "");
  }, [user?.displayName, visible]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert("Name fehlt", "Bitte gib einen Namen ein.");
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ displayName: trimmed });
      onClose();
    } catch (error) {
      Alert.alert("Name konnte nicht gespeichert werden", userErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet onClose={onClose} title="Dein Name" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <Text tone="muted" variant="bodyS">
          So sieht dich die andere Person im Haushalt, zum Beispiel bei „Erledigt von“.
        </Text>
        <Field label="Name" maxLength={NAME_MAX_LENGTH} onChangeText={setName} onSubmitEditing={() => void save()} placeholder="z. B. Kiran" returnKeyType="done" value={name} />
        <Button loading={saving} onPress={() => void save()}>
          Speichern
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
