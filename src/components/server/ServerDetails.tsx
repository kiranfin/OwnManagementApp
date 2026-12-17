import { View } from "react-native";
import { DiscoveredService, ServerView } from "../../types";
import { agentStateLabel, formatAgo, formatBytes, formatTraffic, formatUptime, serverUsage } from "../../utils/server";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { DiscoveredList } from "./DiscoveredList";
import { ServerChart } from "./ServerChart";

function gb(bytes: number | null | undefined) {
  return bytes != null ? formatBytes(bytes, 1) : "k. A.";
}

/** The three "now" tiles: CPU, RAM and disk with their absolute values. */
function NowTiles({ server }: { server: ServerView }) {
  const { live } = server;
  const usage = serverUsage(live);
  const tiles = [
    { label: "CPU", value: usage.cpu != null ? `${Math.round(usage.cpu)} %` : "k. A." },
    { label: "RAM", value: gb(live?.memUsed) },
    { label: "Platte", value: live?.diskUsed != null ? formatBytes(live.diskUsed, 0) : "k. A." }
  ];

  return (
    <View className="flex-row gap-2">
      {tiles.map((tile) => (
        <View className="flex-1 rounded-sm bg-surface-sunken px-2.5 py-2" key={tile.label}>
          <Text tone="muted" variant="caption">
            {tile.label}
          </Text>
          <Text numberOfLines={1} tabular variant="h6">
            {tile.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function hardware(server: ServerView) {
  const { info } = server;
  if (!info) return null;
  const parts = [
    info.cpuCount ? `${info.cpuCount} vCPU` : null,
    info.memTotal ? `${formatBytes(info.memTotal, 1)} RAM` : null,
    info.diskTotal ? formatBytes(info.diskTotal, 0) : null
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Rows of the facts card. Missing facts are left out, a server without data shows only what the owner typed in. */
export function serverFacts(server: ServerView, now = Date.now()) {
  const place = [server.provider, server.location].filter(Boolean).join(", ");
  const bootedAt = server.info?.bootedAt;
  const facts: { label: string; value: string | null }[] = [
    { label: "Anbieter", value: place || null },
    { label: "Adresse", value: server.address },
    { label: "Hardware", value: hardware(server) },
    { label: "System", value: server.info?.os ?? null },
    { label: "Online seit", value: bootedAt ? formatUptime((now - new Date(bootedAt).getTime()) / 1000) : null },
    { label: "Traffic im Monat", value: server.traffic.month ? formatTraffic(server.traffic) : null },
    {
      label: "Daten von",
      value: server.agent.lastSeenAt ? `Agent ${server.agent.version ?? ""}, ${formatAgo(server.agent.lastSeenAt, now)}`.replace("  ", " ") : null
    }
  ];
  return facts.filter((fact): fact is { label: string; value: string } => fact.value !== null);
}

function AgentNotice({ onReconnect, server }: { onReconnect: () => void; server: ServerView }) {
  const waiting = server.agent.state === "waiting";
  if (server.agent.state === "online") return null;

  return (
    <View className="gap-2.5 rounded-md bg-warning-soft px-4 py-3.5">
      <Text tone="warning" variant="h6">
        {waiting ? `Auf ${server.name} läuft noch kein Agent` : `Der Agent auf ${server.name} meldet sich nicht mehr`}
      </Text>
      <Text tone="warning" variant="bodyS">
        {waiting
          ? "Ohne Agent gibt es keine Werte und keine Prüfungen für die Backends dieses Servers."
          : `Zuletzt gesehen ${server.agent.lastSeenAt ? formatAgo(server.agent.lastSeenAt) : "nie"}. Die Werte unten sind der letzte Stand, die Backends dieses Servers zeigen "Unbekannt".`}
      </Text>
      <Button onPress={onReconnect} size="sm" style={{ alignSelf: "flex-start" }} variant="primary">
        Erneut verbinden
      </Button>
    </View>
  );
}

type ServerDetailsProps = {
  discovered: DiscoveredService[];
  onAdopt: (item: DiscoveredService) => void;
  onDismiss: (item: DiscoveredService) => void;
  onEdit: () => void;
  onReconnect: () => void;
  server: ServerView;
};

/** Everything about the selected server: agent notice, now tiles, chart, facts, new finds and the two buttons. */
export function ServerDetails({ discovered, onAdopt, onDismiss, onEdit, onReconnect, server }: ServerDetailsProps) {
  const facts = serverFacts(server);

  return (
    <View className="gap-6">
      <View className="gap-3">
        <SectionTitle>{`Details, ${server.name}`}</SectionTitle>
        <AgentNotice onReconnect={onReconnect} server={server} />
        {server.live || server.agent.state === "online" ? (
          <View className="gap-3 rounded-md border border-line bg-surface p-4">
            <NowTiles server={server} />
            <ServerChart serverId={server.id} />
          </View>
        ) : null}
        {facts.length ? (
          <View className="rounded-md border border-line bg-surface px-4">
            {facts.map((fact, index) => (
              <View className={`flex-row justify-between gap-3 py-3 ${index > 0 ? "border-t border-line" : ""}`} key={fact.label}>
                <Text tone="muted" variant="body">
                  {fact.label}
                </Text>
                <Text className="shrink text-right" tabular variant="label">
                  {fact.value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text className="mx-1" tone="muted" variant="caption">
          {agentStateLabel(server.agent)}
        </Text>
      </View>

      {server.agent.state === "online" ? <DiscoveredList items={discovered} onAdopt={onAdopt} onDismiss={onDismiss} serverName={server.name} /> : null}

      <View className="flex-row gap-2.5">
        <Button onPress={onEdit} style={{ flex: 1 }} variant="outline">
          Server bearbeiten
        </Button>
        <Button onPress={onReconnect} style={{ flex: 1 }} variant="outline">
          Erneut verbinden
        </Button>
      </View>
    </View>
  );
}
