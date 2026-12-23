import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Laptop, Server } from "../ui/icons";
import { useAuthStore } from "../../store/auth.store";
import { autoLocalUrl, BackendTarget, backendSwitchEnabled, resolveBackendUrl, useBackendStore } from "../../store/backend.store";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { useTokens } from "../../theme/useTokens";

const options: { icon: typeof Server; label: string; value: BackendTarget }[] = [
  { icon: Server, label: "Server", value: "server" },
  { icon: Laptop, label: "Lokaler PC", value: "local" }
];

/** Dev-build only: choose between the hosted server and the backend running on the local PC. */
export function BackendSwitcher() {
  const tokens = useTokens();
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
    <View className="gap-2">
      <Text className="px-1" variant="h5">
        Backend (nur Dev)
      </Text>
      <Card>
        <Segmented onChange={selectTarget} options={options} value={state.target} />
        <Input
          autoCapitalize="none"
          autoCorrect={false}
          className="h-12 rounded-sm bg-surface-sunken px-4 text-sm text-ink"
          keyboardType="url"
          onBlur={commitUrl}
          onChangeText={setDraft}
          onSubmitEditing={commitUrl}
          placeholder="http://192.168.x.x:3000/api"
          placeholderTextColor={tokens.inkMuted}
          value={draft}
        />
        <Text tone="muted" variant="bodyS">
          {autoLocalUrl
            ? `Die PC-Adresse wird bei jedem App-Start automatisch aus der Metro-Verbindung erkannt (${autoLocalUrl}). Für "Lokaler PC" wird dieses Feld dann ignoriert.`
            : "PC-Adresse konnte nicht erkannt werden (Tunnel/localhost). Trage die LAN-IP deines PCs ein, z. B. http://192.168.0.10:3000/api."}
        </Text>
      </Card>
    </View>
  );
}
