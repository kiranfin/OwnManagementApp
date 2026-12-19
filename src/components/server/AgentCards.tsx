import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ServerView } from "../../types";
import { formatAgo } from "../../utils/server";
import { Button } from "../ui/Button";
import { ChevronRight, RefreshCw } from "../ui/icons";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

/** Shown in the agent card when the machine's agent also reports for another account. */
export const SHARED_AGENT_HINT = "Der Agent meldet auch an ein weiteres Konto";

/** Amber notice, only while the agent is waiting for its first connection or has not reported for a while. */
export function AgentNotice({ onReinstall, server }: { onReinstall: () => void; server: ServerView }) {
  if (server.agent.state === "online") return null;
  const waiting = server.agent.state === "waiting";

  return (
    <View className="gap-2.5 rounded-md bg-warning-soft px-4 py-3.5">
      <Text tone="warning" variant="h6">
        {waiting ? `Auf ${server.name} läuft noch kein Agent` : "Der Agent meldet sich nicht mehr"}
      </Text>
      <Text tone="warning" variant="bodyS">
        {waiting
          ? "Ohne Agent gibt es keine Werte und keine Prüfungen für die Backends dieses Servers."
          : `Zuletzt gesehen ${server.agent.lastSeenAt ? formatAgo(server.agent.lastSeenAt) : "nie"}. Die Werte unten sind der letzte Stand, die Backends dieses Servers sind unbekannt.`}
      </Text>
      <Button onPress={onReinstall} size="sm" style={{ alignSelf: "flex-start" }} variant="primary">
        Agent neu installieren
      </Button>
    </View>
  );
}

/** Version and last contact of the agent, and the one row to install it again (update or when it hangs). */
export function AgentCard({ onReinstall, server }: { onReinstall: () => void; server: ServerView }) {
  const tokens = useTokens();
  const { agent } = server;

  return (
    <View className="gap-2.5">
      <SectionTitle>Agent</SectionTitle>
      <View className="rounded-md border border-line bg-surface px-4">
        <View className="min-h-14 justify-center py-3">
          <Text variant="h6">{`om-agent${agent.version ? ` ${agent.version}` : ""}`}</Text>
          <Text tone="muted" variant="bodyS">
            {agent.lastSeenAt ? `Zuletzt gesehen ${formatAgo(agent.lastSeenAt)}` : "Noch nicht gemeldet"}
          </Text>
          {agent.sharedWithOtherAccounts ? (
            <Text tone="muted" variant="bodyS">
              {SHARED_AGENT_HINT}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          className="min-h-14 flex-row items-center gap-3 border-t border-line py-3 active:opacity-70"
          onPress={onReinstall}
        >
          <RefreshCw color={tokens.accentText} size={18} />
          <View className="min-w-0 flex-1">
            <Text tone="accent" variant="labelS">
              Agent neu installieren
            </Text>
            <Text tone="muted" variant="bodyS">
              {agent.outdated ? "Neue Version verfügbar" : "Zum Aktualisieren oder wenn er hängt"}
            </Text>
          </View>
          <ChevronRight color={tokens.inkMuted} size={18} />
        </Pressable>
      </View>
    </View>
  );
}
