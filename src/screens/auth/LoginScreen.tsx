import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { AccentBand } from "../../components/auth/AccentBand";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { UserRound } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { Text } from "../../components/ui/Text";
import { useAuthStore } from "../../store/auth.store";
import { serverChoiceEnabled, useBackendStore } from "../../store/backend.store";

export function LoginScreen({ navigation }: { navigation: { navigate(route: string): void } }) {
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const savedAccounts = useAuthStore((state) => state.savedAccounts);
  const switchAccount = useAuthStore((state) => state.switchAccount);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [switchingAccountId, setSwitchingAccountId] = useState<string | null>(null);

  async function handleLogin() {
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      showAlert("Login fehlgeschlagen", err instanceof Error ? err.message : "Bitte prüfe deine Eingaben.");
    }
  }

  async function handleQuickSwitch(userId: string) {
    if (switchingAccountId) return;
    setSwitchingAccountId(userId);

    try {
      await switchAccount(userId);
    } catch (err) {
      showAlert("Accountwechsel fehlgeschlagen", err instanceof Error ? err.message : "Bitte logge dich erneut ein.");
    } finally {
      setSwitchingAccountId(null);
    }
  }

  return (
    <Screen>
      <AccentBand />

      <View className="gap-1.5 px-1 pb-2 pt-10">
        <Text variant="h1">OwnManagement</Text>
        <Text tone="soft" variant="bodyL">
          Dein Notizbuch für den Alltag. Melde dich an, um weiterzumachen.
        </Text>
      </View>

      <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
      <Field error={error ?? undefined} label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
      <Button block loading={loading} onPress={handleLogin}>
        Einloggen
      </Button>

      <View className="flex-row items-center justify-center">
        <Text tone="muted" variant="bodyS">
          Noch keinen Account?
        </Text>
        <Button onPress={() => navigation.navigate("Register")} size="sm" variant="ghost">
          Account erstellen
        </Button>
      </View>

      {serverChoiceEnabled ? (
        <Button onPress={() => useBackendStore.getState().setEditingServer(true)} size="sm" variant="ghost">
          Anderer Server
        </Button>
      ) : null}

      {savedAccounts.length ? (
        <View className="gap-2 border-t border-line pt-4">
          <Text className="px-1" tone="soft" variant="h6">
            Quick Switch
          </Text>
          <ListGroup>
            {savedAccounts.map((account) => (
              <ListRow
                chevron
                icon={UserRound}
                iconTone="blue"
                key={account.user.id}
                onPress={() => handleQuickSwitch(account.user.id)}
                subtitle={account.user.email}
                title={account.user.displayName ?? "OwnManagement User"}
                value={switchingAccountId === account.user.id ? "Wechselt" : undefined}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}

      <BackendSwitcher />
    </Screen>
  );
}
