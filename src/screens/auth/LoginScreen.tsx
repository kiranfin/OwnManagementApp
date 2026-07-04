import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";

export function LoginScreen({ navigation }: { navigation: any }) {
  const colors = useThemeColors();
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
      <View style={styles.hero}>
        <View
          style={[
            styles.logo,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.primary
            }
          ]}
        >
          <Sparkles color="#FFFFFF" size={28} />
        </View>
        <Text style={[styles.appName, { color: colors.text }]}>OwnManagement</Text>
      </View>

      <Card style={styles.formCard}>
        <Text style={[styles.formTitle, { color: colors.text }]}>Einloggen</Text>
        <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
        <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <PrimaryButton loading={loading} onPress={handleLogin}>
          Einloggen
        </PrimaryButton>
      </Card>

      <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkButton}>
        <Text style={[styles.linkMuted, { color: colors.muted }]}>Noch keinen Account?</Text>
        <Text style={[styles.link, { color: colors.primary }]}>Account erstellen</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  appName: {
    fontSize: 34,
    fontWeight: "900"
  },
  error: {
    fontSize: 14,
    fontWeight: "700"
  },
  formCard: {
    gap: 14
  },
  formTitle: {
    fontSize: 20,
    fontWeight: "900"
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingTop: 18
  },
  link: {
    fontWeight: "900"
  },
  linkButton: {
    alignItems: "center",
    gap: 4,
    padding: 10
  },
  linkMuted: {
    fontSize: 13,
    fontWeight: "700"
  },
  logo: {
    alignItems: "center",
    borderRadius: 24,
    height: 68,
    justifyContent: "center",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    width: 68
  }
});
