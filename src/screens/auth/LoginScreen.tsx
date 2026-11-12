import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Sparkles, UserRound } from "../../components/ui/icons";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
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
  const savedAccounts = useAuthStore((state) => state.savedAccounts);
  const switchAccount = useAuthStore((state) => state.switchAccount);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [switchingAccountId, setSwitchingAccountId] = useState<string | null>(null);

  async function handleLogin() {
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      Alert.alert("Login fehlgeschlagen", err instanceof Error ? err.message : "Bitte prüfe deine Eingaben.");
    }
  }

  async function handleQuickSwitch(userId: string) {
    setSwitchingAccountId(userId);

    try {
      await switchAccount(userId);
    } catch (err) {
      Alert.alert("Accountwechsel fehlgeschlagen", err instanceof Error ? err.message : "Bitte logge dich erneut ein.");
    } finally {
      setSwitchingAccountId(null);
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

      {savedAccounts.length ? (
        <Card style={styles.quickSwitchCard}>
          <Text style={[styles.formTitle, { color: colors.text }]}>Quick Switch</Text>
          {savedAccounts.map((account) => {
            const switching = switchingAccountId === account.user.id;

            return (
              <Pressable
                disabled={Boolean(switchingAccountId)}
                key={account.user.id}
                onPress={() => handleQuickSwitch(account.user.id)}
                style={({ pressed }) => [styles.accountRow, { backgroundColor: colors.input }, pressed && styles.pressed]}
              >
                <View style={[styles.accountIcon, { backgroundColor: colors.accentSoft }]}>
                  {switching ? <Check color={colors.primary} size={18} strokeWidth={3} /> : <UserRound color={colors.primary} size={18} />}
                </View>
                <View style={styles.accountText}>
                  <Text numberOfLines={1} style={[styles.accountName, { color: colors.text }]}>
                    {account.user.displayName ?? "OwnManagement User"}
                  </Text>
                  <Text numberOfLines={1} style={[styles.accountMail, { color: colors.muted }]}>
                    {account.user.email}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : null}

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

      <BackendSwitcher />
    </Screen>
  );
}

const styles = StyleSheet.create({
  accountIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  accountMail: {
    fontSize: 13,
    fontWeight: "700"
  },
  accountName: {
    fontSize: 15,
    fontWeight: "700"
  },
  accountRow: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 10,
    paddingVertical: 9
  },
  accountText: {
    flex: 1,
    gap: 2
  },
  appName: {
    fontSize: 34,
    fontWeight: "700"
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
    fontWeight: "700"
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingTop: 18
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
    borderRadius: 24,
    height: 68,
    justifyContent: "center",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    width: 68
  },
  pressed: {
    opacity: 0.72
  },
  quickSwitchCard: {
    gap: 10
  }
});
