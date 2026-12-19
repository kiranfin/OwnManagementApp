import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { AccentBand } from "../../components/auth/AccentBand";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Text } from "../../components/ui/Text";
import { useAuthStore } from "../../store/auth.store";

export function RegisterScreen({ navigation }: { navigation: { goBack(): void } }) {
  const register = useAuthStore((state) => state.register);
  const loading = useAuthStore((state) => state.loading);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleRegister() {
    try {
      await register({ displayName: displayName.trim() || undefined, email: email.trim(), password });
    } catch (err) {
      showAlert("Registrierung fehlgeschlagen", err instanceof Error ? err.message : "Bitte prüfe deine Eingaben.");
    }
  }

  return (
    <Screen>
      <AccentBand />

      <View className="gap-1.5 px-1 pb-2 pt-10">
        <Text variant="h1">Account erstellen</Text>
        <Text tone="soft" variant="bodyL">
          Ein paar Angaben, dann kannst du loslegen.
        </Text>
      </View>

      <Field label="Name" onChangeText={setDisplayName} placeholder="Kiran" value={displayName} />
      <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
      <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
      <Button block loading={loading} onPress={handleRegister}>
        Registrieren
      </Button>

      <View className="flex-row items-center justify-center">
        <Text tone="muted" variant="bodyS">
          Schon dabei?
        </Text>
        <Button onPress={() => navigation.goBack()} size="sm" variant="ghost">
          Zurück zum Login
        </Button>
      </View>
    </Screen>
  );
}
