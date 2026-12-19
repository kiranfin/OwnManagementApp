import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useHousehold } from "../../hooks/useHousehold";
import { useAuthStore } from "../../store/auth.store";
import { userErrorMessage } from "../../utils/errors";
import { Avatar } from "../ui/Avatar";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Camera } from "../ui/icons";
import { Text } from "../ui/Text";

const NAME_MAX_LENGTH = 40;
/** The picture is shown at 112 dp at most, 256 px is sharp enough and keeps the upload small. */
const AVATAR_SIZE_PX = 256;
const AVATAR_QUALITY = 0.8;

type ProfileSheetProps = { onClose: () => void; visible: boolean };

/** Profile: picture (choose, change, remove) and the name the other household member sees. Board "Profil Sheet". */
export function ProfileSheet({ onClose, visible }: ProfileSheetProps) {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const setAvatar = useAuthStore((state) => state.setAvatar);
  const removeAvatar = useAuthStore((state) => state.removeAvatar);
  const { household } = useHousehold();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const partner = household?.members.find((member) => member.id !== user?.id);
  const preview = useAuthStore((state) => state.avatarPreviewUri);
  const hasPhoto = Boolean(user?.avatarUrl) || preview !== null;

  useEffect(() => {
    if (visible) setName(user?.displayName ?? "");
  }, [user?.displayName, visible]);

  const choosePhoto = async () => {
    setPicking(true);
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], mediaTypes: ["images"], quality: 1 });
      if (picked.canceled || !picked.assets[0]) return;

      const small = await ImageManipulator.manipulateAsync(picked.assets[0].uri, [{ resize: { width: AVATAR_SIZE_PX } }], {
        compress: AVATAR_QUALITY,
        format: ImageManipulator.SaveFormat.JPEG
      });
      await setAvatar({ mimeType: "image/jpeg", name: "avatar.jpg", uri: small.uri });
    } catch (error) {
      showAlert("Bild konnte nicht geladen werden", userErrorMessage(error));
    } finally {
      setPicking(false);
    }
  };

  const confirmRemove = () =>
    showAlert("Foto entfernen?", "Dann siehst du wieder deine Initialen.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void removeAvatar(), style: "destructive", text: "Entfernen" }
    ]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert("Name fehlt", "Bitte gib einen Namen ein.", undefined, { tone: "info" });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ displayName: trimmed });
      onClose();
    } catch (error) {
      showAlert("Name konnte nicht gespeichert werden", userErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const shownName = user.displayName?.trim() || user.email.split("@")[0];

  return (
    <BottomSheet onClose={onClose} title="Profil" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <View className="items-center gap-3">
          <Avatar person={{ avatarUrl: user.avatarUrl, displayName: shownName, id: user.id }} size={112} />
          <Button icon={Camera} loading={picking} onPress={() => void choosePhoto()} size="sm" variant="secondary">
            {hasPhoto ? "Foto ändern" : "Foto wählen"}
          </Button>
          {hasPhoto ? (
            <Button onPress={confirmRemove} size="sm" variant="danger-text">
              Entfernen
            </Button>
          ) : null}
          <Text className="text-center" tone="muted" variant="bodyS">
            {partner ? `Das Foto sehen nur du und ${partner.displayName}.` : "Das Foto sehen nur du und die Mitglieder deines Haushalts."}
          </Text>
        </View>
        <Field label="Name" maxLength={NAME_MAX_LENGTH} onChangeText={setName} onSubmitEditing={() => void save()} placeholder="z. B. Kiran" returnKeyType="done" value={name} />
        <Button loading={saving} onPress={() => void save()}>
          Speichern
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
