import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";

export function RegisterScreen({ navigation }: { navigation: any }) {
  const register = useAuthStore((state) => state.register);
  const loading = useAuthStore((state) => state.loading);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleRegister() {
    try {
      await register({ displayName: displayName.trim() || undefined, email: email.trim(), password });
    } catch (err) {
      Alert.alert("Registrierung fehlgeschlagen", err instanceof Error ? err.message : "Bitte pruefe deine Eingaben.");
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Account erstellen</Title>
        <Muted>Deine Daten bleiben an deinen User gebunden.</Muted>
      </View>
      <Field label="Name" onChangeText={setDisplayName} value={displayName} />
      <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
      <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
      <PrimaryButton loading={loading} onPress={handleRegister}>
        Registrieren
      </PrimaryButton>
      <Pressable onPress={() => navigation.goBack()} style={styles.linkButton}>
        <Text style={styles.link}>Zurueck zum Login</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
    marginBottom: 8
  },
  link: {
    color: colors.primary,
    fontWeight: "700"
  },
  linkButton: {
    alignItems: "center",
    padding: 10
  }
});
