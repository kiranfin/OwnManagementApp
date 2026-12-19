import { useState } from "react";
import { View } from "react-native";
import { financeApi } from "../../api/finance.api";
import { useAuthStore } from "../../store/auth.store";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Field } from "../ui/Field";
import { Text } from "../ui/Text";

type ForgotPinDialogProps = { onClose: () => void; onVerified: () => void; visible: boolean };

/** "PIN vergessen": the account password proves it is the owner, then a new PIN can be chosen. */
export function ForgotPinDialog({ onClose, onVerified, visible }: ForgotPinDialogProps) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);

  const close = () => {
    setPassword("");
    setError(undefined);
    onClose();
  };

  const submit = async () => {
    setChecking(true);
    setError(undefined);

    try {
      await financeApi.verifyPassword(token, password);
      setPassword("");
      onVerified();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Das Passwort konnte nicht geprüft werden.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <Dialog onClose={close} visible={visible}>
      <Text variant="h5">PIN vergessen</Text>
      <Text tone="soft" variant="body">
        Gib das Passwort deines Kontos ein. Danach legst du eine neue PIN fest.
      </Text>
      <Field autoCapitalize="none" autoCorrect={false} error={error} label="Passwort" onChangeText={setPassword} secureTextEntry textContentType="password" value={password} />
      <View className="flex-row gap-3">
        <Button onPress={close} style={{ flex: 1 }} variant="outline">
          Abbrechen
        </Button>
        <Button disabled={password.length === 0} loading={checking} onPress={() => void submit()} style={{ flex: 1 }}>
          Weiter
        </Button>
      </View>
    </Dialog>
  );
}
