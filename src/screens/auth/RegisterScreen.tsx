import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft, Sparkles } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";

export function RegisterScreen({ navigation }: { navigation: any }) {
  const colors = useThemeColors();
  const register = useAuthStore((state) => state.register);
  const loading = useAuthStore((state) => state.loading);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleRegister() {
    try {
      await register({ displayName: displayName.trim() || undefined, email: email.trim(), password });
    } catch (err) {
      Alert.alert("Registrierung fehlgeschlagen", err instanceof Error ? err.message : "Bitte prüfe deine Eingaben.");
    }
  }

  return (
    <Screen>
      <Pressable
        onPress={() => navigation.goBack()}
        style={[
          styles.backButton,
          {
            backgroundColor: colors.card,
            borderColor: colors.border
          }
        ]}
      >
        <ArrowLeft color={colors.text} size={18} />
      </Pressable>

      <View style={styles.hero}>
        <View style={[styles.logo, { backgroundColor: colors.primary }]}>
          <Sparkles color="#FFFFFF" size={24} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>OwnManagement</Text>
      </View>

      <Card style={styles.formCard}>
        <Field label="Name" onChangeText={setDisplayName} placeholder="Kiran" value={displayName} />
        <Field autoCapitalize="none" keyboardType="email-address" label="E-Mail" onChangeText={setEmail} value={email} />
        <Field label="Passwort" onChangeText={setPassword} secureTextEntry value={password} />
        <PrimaryButton loading={loading} onPress={handleRegister}>
          Registrieren
        </PrimaryButton>
      </Card>

      <Pressable onPress={() => navigation.goBack()} style={styles.linkButton}>
        <Text style={[styles.linkMuted, { color: colors.muted }]}>Schon dabei?</Text>
        <Text style={[styles.link, { color: colors.primary }]}>Zurück zum Login</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  formCard: {
    gap: 14
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingTop: 6
  },
  link: {
    fontWeight: "700"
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
    borderRadius: 22,
    height: 62,
    justifyContent: "center",
    width: 62
  },
  title: {
    fontSize: 30,
    fontWeight: "700"
  }
});
