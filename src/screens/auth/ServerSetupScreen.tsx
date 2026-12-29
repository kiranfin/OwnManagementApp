import { useState } from "react";
import { View } from "react-native";
import { isBackendAt } from "../../api/serverCheck";
import { AccentBand } from "../../components/auth/AccentBand";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Text } from "../../components/ui/Text";
import { useBackendStore } from "../../store/backend.store";
import { connectServer } from "../../store/connectServer";
import { toApiUrl } from "../../utils/serverAddress";

/** Asks once for the address of the own backend, and again when it should change. */
export function ServerSetupScreen() {
  const savedUrl = useBackendStore((state) => state.serverUrl);
  const [address, setAddress] = useState(savedUrl?.replace(/\/api$/, "") ?? "");
  const [error, setError] = useState<string>();
  const [checking, setChecking] = useState(false);

  async function connect() {
    const apiUrl = toApiUrl(address);
    if (!apiUrl) {
      setError("Gib eine Adresse wie server.example.com ein");
      return;
    }

    setError(undefined);
    setChecking(true);
    const reachable = await isBackendAt(apiUrl);
    if (!reachable) {
      setError("Unter dieser Adresse antwortet kein OwnManagement Server");
      setChecking(false);
      return;
    }

    await connectServer(apiUrl);
  }

  return (
    <Screen>
      <AccentBand />

      <View className="gap-1.5 px-1 pb-2 pt-10">
        <Text variant="h1">Server verbinden</Text>
        <Text tone="soft" variant="bodyL">
          Gib die Adresse deines OwnManagement Servers ein.
        </Text>
      </View>

      <Field autoCapitalize="none" autoCorrect={false} error={error} keyboardType="url" label="Adresse" onChangeText={setAddress} onSubmitEditing={() => void connect()} value={address} />
      <Button block loading={checking} onPress={() => void connect()}>
        Verbinden
      </Button>
      {savedUrl ? (
        <Button onPress={() => useBackendStore.getState().setEditingServer(false)} variant="ghost">
          Abbrechen
        </Button>
      ) : null}
    </Screen>
  );
}
