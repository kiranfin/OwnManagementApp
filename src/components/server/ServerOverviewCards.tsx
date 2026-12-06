import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ServerOverview } from "../../types";
import { formatBytes, formatPercent, formatUptime, HETZNER_STATUS } from "../../utils/server";
import { Card } from "../ui/Card";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";

/** Fill color of a usage bar: accent, then warning from 65 percent and danger from 85 percent. */
export function usageFill(percent: number | null, tokens: ReturnType<typeof useTokens>) {
  if (percent == null) return tokens.line;
  if (percent >= 85) return tokens.danger;
  if (percent >= 65) return tokens.warning;
  return tokens.accent;
}

/** Name, type, status and the four facts below it. Falls back to local values without a Hetzner token. */
export function ServerInfoCard({ overview }: { overview: ServerOverview }) {
  const { server, system } = overview;
  const status = server ? (HETZNER_STATUS[server.status] ?? HETZNER_STATUS.unknown) : null;
  const typeLine = server
    ? `${server.type.name}, ${server.type.cores} vCPU, ${server.type.memoryGb} GB RAM, ${server.type.diskGb} GB`
    : `${system.cpuCount} Kerne, ${system.platform}`;

  const facts = [
    server ? { label: "Standort", value: `${server.location.city}, ${server.location.code}` } : null,
    server?.ipv4 ? { label: "IPv4", value: server.ipv4 } : null,
    { label: "Online seit", value: formatUptime(system.uptimeSeconds) },
    server?.image ? { label: "System", value: server.image } : { label: "Host", value: system.hostname }
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  return (
    <Card>
      <View className="flex-row items-start gap-3">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text numberOfLines={1} variant="h5">
            {server?.name ?? system.hostname}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {typeLine}
          </Text>
        </View>
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
      </View>

      <View className="flex-row flex-wrap justify-between gap-2">
        {facts.map((fact) => (
          <View className="w-[48%] gap-px rounded-sm bg-surface-sunken px-2.5 py-2" key={fact.label}>
            <Text tone="muted" variant="caption">
              {fact.label}
            </Text>
            <Text numberOfLines={1} variant="labelS">
              {fact.value}
            </Text>
          </View>
        ))}
      </View>

      {!overview.hetznerConfigured ? (
        <Text tone="muted" variant="bodyS">
          Ohne HETZNER_API_TOKEN im Backend gibt es nur die lokalen Werte, keinen Verlauf und keinen Traffic.
        </Text>
      ) : null}
      {overview.hetznerError ? (
        <Text tone="danger" variant="bodyS">
          {overview.hetznerError}
        </Text>
      ) : null}
    </Card>
  );
}

type Tile = { label: string; value: string; percent: number | null; sub: string };

export function ServerStatTiles({ overview }: { overview: ServerOverview }) {
  const tokens = useTokens();
  const { server, system } = overview;
  const cores = server?.type.cores ?? system.cpuCount;

  const memoryUsed = system.memory ? system.memory.totalBytes - system.memory.availableBytes : null;
  const diskUsed = system.disk ? system.disk.totalBytes - system.disk.freeBytes : null;
  const traffic = server?.traffic;
  const share = (part: number | null | undefined, total: number | null | undefined) =>
    part != null && total ? Math.min(100, (part / total) * 100) : null;

  const tiles: Tile[] = [
    {
      label: "CPU",
      percent: system.cpuPercent,
      sub: system.load ? `${cores} vCPU, Load ${system.load[0].toFixed(2).replace(".", ",")}` : `${cores} vCPU`,
      value: system.cpuPercent != null ? formatPercent(system.cpuPercent) : "Misst noch"
    },
    {
      label: "RAM",
      percent: share(memoryUsed, system.memory?.totalBytes),
      sub: system.memory ? `von ${formatBytes(system.memory.totalBytes, 0)}, ${formatPercent(share(memoryUsed, system.memory.totalBytes) ?? 0)}` : "Nicht verfügbar",
      value: memoryUsed != null ? formatBytes(memoryUsed) : "k. A."
    },
    {
      label: "Platte",
      percent: share(diskUsed, system.disk?.totalBytes),
      sub: system.disk ? `von ${formatBytes(system.disk.totalBytes, 0)}, ${formatPercent(share(diskUsed, system.disk.totalBytes) ?? 0)}` : "Nicht verfügbar",
      value: diskUsed != null ? formatBytes(diskUsed, 0) : "k. A."
    },
    {
      label: "Traffic",
      percent: share(traffic?.outgoingBytes, traffic?.includedBytes),
      sub: traffic?.includedBytes ? `von ${formatBytes(traffic.includedBytes, 0)} ausgehend` : "Nur mit Hetzner Token",
      value: traffic?.outgoingBytes != null ? formatBytes(traffic.outgoingBytes, 0) : "k. A."
    }
  ];

  return (
    <View className="flex-row flex-wrap justify-between gap-3">
      {tiles.map((tile) => (
        <View className="w-[48%] gap-1.5 rounded-md border border-line bg-surface px-3.5 py-3" key={tile.label}>
          <Text className="uppercase" tone="muted" variant="caption">
            {tile.label}
          </Text>
          <Text numberOfLines={1} tabular variant="h4">
            {tile.value}
          </Text>
          <View className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
            <View className="h-1.5 rounded-full" style={{ backgroundColor: usageFill(tile.percent, tokens), width: `${Math.max(tile.percent ?? 0, 3)}%` }} />
          </View>
          <Text numberOfLines={1} tone="muted" variant="caption">
            {tile.sub}
          </Text>
        </View>
      ))}
    </View>
  );
}
