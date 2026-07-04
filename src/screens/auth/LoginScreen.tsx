import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, CheckSquare, LayoutGrid, Sparkles } from "lucide-react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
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
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Sparkles color="#FFFFFF" size={28} />
        </View>
        <Text style={styles.appName}>DailyHub</Text>
        <Text style={styles.subtitle}>Todos, Haushalt, Notes und Alltagssachen an einem Ort.</Text>
      </View>

      <View style={styles.previewGrid}>
        <Card style={styles.previewCard}>
          <CheckSquare color={colors.primary} size={18} />
          <Text style={styles.previewTitle}>Prio Lanes</Text>
        </Card>
        <Card style={styles.previewCard}>
          <Bell color={colors.warning} size={18} />
          <Text style={styles.previewTitle}>Reminder</Text>
        </Card>
        <Card style={styles.previewCard}>
          <LayoutGrid color={colors.success} size={18} />
          <Text style={styles.previewTitle}>Dashboard</Text>
        </Card>
      </View>

      <Card style={styles.formCard}>
        <Text style={styles.formTitle}>Einloggen</Text>
        <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
        <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton loading={loading} onPress={handleLogin}>
          Einloggen
        </PrimaryButton>
      </Card>

      <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkButton}>
        <Text style={styles.linkMuted}>Noch keinen Account?</Text>
        <Text style={styles.link}>Account erstellen</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  appName: {
    color: colors.text,
    fontSize: 34,
    fontWeight: "900"
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "700"
  },
  formCard: {
    gap: 14
  },
  formTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingTop: 18
  },
  link: {
    color: colors.primary,
    fontWeight: "900"
  },
  linkButton: {
    alignItems: "center",
    gap: 4,
    padding: 10
  },
  linkMuted: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  logo: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 24,
    height: 68,
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    width: 68
  },
  previewCard: {
    flex: 1,
    minHeight: 84,
    padding: 12
  },
  previewGrid: {
    flexDirection: "row",
    gap: 10
  },
  previewTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 21,
    maxWidth: 280,
    textAlign: "center"
  }
});
