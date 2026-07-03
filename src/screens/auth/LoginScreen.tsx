import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";

export function LoginScreen({ navigation }: { navigation: any }) {
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleLogin() {
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      Alert.alert("Login fehlgeschlagen", err instanceof Error ? err.message : "Bitte pruefe deine Eingaben.");
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Own Management</Title>
        <Muted>Einloggen und direkt in deinen heutigen Stand springen.</Muted>
      </View>
      <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
      <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton loading={loading} onPress={handleLogin}>
        Einloggen
      </PrimaryButton>
      <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkButton}>
        <Text style={styles.link}>Account erstellen</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: 14
  },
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
