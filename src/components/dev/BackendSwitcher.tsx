import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Laptop, Server } from "lucide-react-native";
import { useAuthStore } from "../../store/auth.store";
import { autoLocalUrl, BackendTarget, backendSwitchEnabled, resolveBackendUrl, useBackendStore } from "../../store/backend.store";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { Card } from "../ui/Card";
import { SectionTitle } from "../ui/Typography";

const options: { icon: typeof Server; label: string; value: BackendTarget }[] = [
  { icon: Server, label: "Server", value: "server" },
  { icon: Laptop, label: "Lokaler PC", value: "local" }
];

/** Dev-build only: choose between the hosted server and the backend running on the local PC. */
export function BackendSwitcher() {
  const accent = useThemeStore((state) => state.accent);
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const state = useBackendStore();
  const activeUrl = resolveBackendUrl(state.target, state);
  const [draft, setDraft] = useState(activeUrl);

  useEffect(() => {
    setDraft(activeUrl);
  }, [activeUrl]);

  if (!backendSwitchEnabled) return null;

  async function selectTarget(target: BackendTarget) {
    if (target === state.target) return;

    state.setTarget(target);
    queryClient.clear();
    // Reload the session stored for the newly selected backend (or fall back to the login screen).
    await bootstrap();
  }

  function commitUrl() {
    if (draft.trim() === activeUrl) return;

    state.setUrl(state.target, draft);
    queryClient.clear();
  }

  return (
    <View style={styles.block}>
      <SectionTitle>Backend (nur Dev)</SectionTitle>
      <Card style={styles.card}>
        <View style={styles.options}>
          {options.map(({ icon: Icon, label, value }) => {
            const selected = state.target === value;

            return (
              <Pressable key={value} onPress={() => selectTarget(value)} style={[styles.option, selected && { backgroundColor: `${accent}16` }]}>
                <Icon color={selected ? accent : colors.muted} size={20} />
                <Text style={[styles.optionText, { color: selected ? accent : colors.muted }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onBlur={commitUrl}
          onChangeText={setDraft}
          onSubmitEditing={commitUrl}
          placeholder="http://192.168.x.x:3000/api"
          placeholderTextColor="#98A2B3"
          style={[styles.input, { backgroundColor: colors.input, color: colors.text }]}
          value={draft}
        />
        <Text style={[styles.hint, { color: colors.muted }]}>
          {autoLocalUrl
            ? `Die PC-Adresse wird bei jedem App-Start automatisch aus der Metro-Verbindung erkannt (${autoLocalUrl}). Für "Lokaler PC" wird dieses Feld dann ignoriert.`
            : "PC-Adresse konnte nicht erkannt werden (Tunnel/localhost). Trage die LAN-IP deines PCs ein, z. B. http://192.168.0.10:3000/api."}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 12
  },
  card: {
    gap: 12
  },
  hint: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17
  },
  input: {
    borderRadius: 14,
    fontSize: 14,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  option: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    paddingVertical: 14
  },
  optionText: {
    fontSize: 14,
    fontWeight: "900"
  },
  options: {
    flexDirection: "row",
    gap: 8
  }
});
