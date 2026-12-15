import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Share, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { AgentSetup, ServerView } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Check, Share as ShareIcon } from "../ui/icons";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";

/** The overview is asked again this often while the sheet waits for the first report of the agent. */
const WAIT_POLL_MS = 5000;

type AgentSetupSheetProps = {
  onClose: () => void;
  /** Null while the key is being created. The command and key are shown only here, the backend keeps only a hash. */
  setup: AgentSetup | null;
  /** The server as the overview shows it now, so the sheet can tell when the agent has connected. */
  server: ServerView | null;
  visible: boolean;
};

/**
 * Shows the install command for the agent of one server, once. The command is shared with the share sheet (pasting it
 * into a terminal on the server installs and starts the agent), and the sheet turns into "Agent verbunden" as soon as
 * the overview shows a report that came after the sheet opened.
 */
export function AgentSetupSheet({ onClose, server, setup, visible }: AgentSetupSheetProps) {
  const tokens = useTokens();
  const queryClient = useQueryClient();
  // The report time the server had when this setup appeared. Only a later report means the new agent has connected.
  const [baseline, setBaseline] = useState<{ seenAt: string | null; setup: AgentSetup | null }>({ seenAt: null, setup: null });
  if (baseline.setup !== setup) setBaseline({ seenAt: server?.agent.lastSeenAt ?? null, setup });

  const connected = Boolean(setup && server && server.agent.state === "online" && server.agent.lastSeenAt !== baseline.seenAt);

  useEffect(() => {
    if (!visible || !setup || connected) return undefined;
    const timer = setInterval(() => void queryClient.invalidateQueries({ queryKey: ["server", "overview"] }), WAIT_POLL_MS);
    return () => clearInterval(timer);
  }, [connected, queryClient, setup, visible]);

  const share = async () => {
    if (!setup?.installCommand) return;
    try {
      await Share.share({ message: setup.installCommand });
    } catch (error) {
      Alert.alert("Teilen nicht möglich", error instanceof Error ? error.message : "Fehler");
    }
  };

  return (
    <BottomSheet onClose={onClose} title={server ? `Agent für ${server.name}` : "Agent einrichten"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        {!setup ? (
          <LoadingIndicator />
        ) : (
          <>
            <Text tone="muted" variant="bodyS">
              Führe diesen Befehl auf dem Server aus, am besten als der Benutzer, unter dem deine Backends laufen. Er installiert den Agent
              und startet ihn. Der Schlüssel darin wird nur jetzt angezeigt.
            </Text>

            {setup.installCommand ? (
              <View className="gap-3">
                <View className="rounded-sm bg-surface-sunken p-3.5">
                  <Text selectable style={{ fontFamily: "monospace" }} variant="bodyS">
                    {setup.installCommand}
                  </Text>
                </View>
                <Button icon={ShareIcon} onPress={() => void share()}>
                  Befehl teilen
                </Button>
              </View>
            ) : (
              <View className="gap-3">
                <View className="gap-1 rounded-sm bg-warning-soft p-3.5">
                  <Text tone="warning" variant="labelS">
                    Das Backend kennt seine öffentliche Adresse nicht
                  </Text>
                  <Text tone="warning" variant="bodyS">
                    Setze PUBLIC_BASE_URL in der .env des Backends, dann gibt es hier einen fertigen Befehl. Bis dahin kannst du den
                    Schlüssel von Hand eintragen.
                  </Text>
                </View>
                <View className="rounded-sm bg-surface-sunken p-3.5">
                  <Text selectable style={{ fontFamily: "monospace" }} variant="bodyS">
                    {setup.agentToken}
                  </Text>
                </View>
              </View>
            )}

            <View className="min-h-12 flex-row items-center gap-2.5 rounded-sm bg-surface-sunken px-3.5 py-2.5">
              {connected ? <Check color={tokens.successText} size={18} /> : <ActivityIndicator color={tokens.accentText} />}
              <Text className="flex-1" tone={connected ? "success" : "soft"} variant="labelS">
                {connected ? "Agent verbunden" : "Wartet auf den ersten Bericht des Agents"}
              </Text>
            </View>

            <Button onPress={onClose} variant={connected ? "primary" : "outline"}>
              {connected ? "Fertig" : "Später"}
            </Button>
          </>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
