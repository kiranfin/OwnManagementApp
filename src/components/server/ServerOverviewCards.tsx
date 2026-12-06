import { StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { ServerOverview } from "../../types";
import { formatBytes, formatPercent, formatUptime, HETZNER_STATUS } from "../../utils/server";
import { Card } from "../ui/Card";
import { StatusPill } from "../ui/StatusPill";
import { fonts } from "../../theme/fonts";

/** Name, type, status and the four facts below it. Falls back to local values without a Hetzner token. */
export function ServerInfoCard({ overview }: { overview: ServerOverview }) {
  const colors = useThemeColors();
  const { server, system } = overview;
  const status = server ? (HETZNER_STATUS[server.status] ?? HETZNER_STATUS.unknown) : null;
  const typeLine = server
    ? `${server.type.name} · ${server.type.cores} vCPU · ${server.type.memoryGb} GB RAM · ${server.type.diskGb} GB`
    : `${system.cpuCount} Kerne · ${system.platform}`;

  const facts = [
    server ? { label: "Standort", value: `${server.location.city} · ${server.location.code}` } : null,
    server?.ipv4 ? { label: "IPv4", value: server.ipv4 } : null,
    { label: "Online seit", value: formatUptime(system.uptimeSeconds) },
    server?.image ? { label: "System", value: server.image } : { label: "Host", value: system.hostname }
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <View style={styles.titleBlock}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {server?.name ?? system.hostname}
          </Text>
          <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
            {typeLine}
          </Text>
        </View>
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
      </View>

      <View style={styles.facts}>
        {facts.map((fact) => (
          <View key={fact.label} style={[styles.fact, { backgroundColor: colors.input }]}>
            <Text style={[styles.factLabel, { color: colors.muted }]}>{fact.label}</Text>
            <Text numberOfLines={1} style={[styles.factValue, { color: colors.text }]}>
              {fact.value}
            </Text>
          </View>
        ))}
      </View>

      {!overview.hetznerConfigured ? (
        <Text style={[styles.hint, { color: colors.muted }]}>
          Ohne HETZNER_API_TOKEN im Backend gibt es nur die lokalen Werte, keinen Verlauf und keinen Traffic.
        </Text>
      ) : null}
      {overview.hetznerError ? (
        <Text style={[styles.hint, { color: colors.dangerText }]}>{overview.hetznerError}</Text>
      ) : null}
    </Card>
  );
}

type Tile = { label: string; value: string; percent: number | null; sub: string };

export function ServerStatTiles({ overview }: { overview: ServerOverview }) {
  const colors = useThemeColors();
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
      sub: system.load ? `${cores} vCPU · Load ${system.load[0].toFixed(2).replace(".", ",")}` : `${cores} vCPU`,
      value: system.cpuPercent != null ? formatPercent(system.cpuPercent) : "Misst noch"
    },
    {
      label: "RAM",
      percent: share(memoryUsed, system.memory?.totalBytes),
      sub: system.memory ? `von ${formatBytes(system.memory.totalBytes, 0)} · ${formatPercent(share(memoryUsed, system.memory.totalBytes) ?? 0)}` : "Nicht verfügbar",
      value: memoryUsed != null ? formatBytes(memoryUsed) : "k. A."
    },
    {
      label: "Platte",
      percent: share(diskUsed, system.disk?.totalBytes),
      sub: system.disk ? `von ${formatBytes(system.disk.totalBytes, 0)} · ${formatPercent(share(diskUsed, system.disk.totalBytes) ?? 0)}` : "Nicht verfügbar",
      value: diskUsed != null ? formatBytes(diskUsed, 0) : "k. A."
    },
    {
      label: "Traffic",
      percent: share(traffic?.outgoingBytes, traffic?.includedBytes),
      sub: traffic?.includedBytes ? `von ${formatBytes(traffic.includedBytes, 0)} · ausgehend` : "Nur mit Hetzner Token",
      value: traffic?.outgoingBytes != null ? formatBytes(traffic.outgoingBytes, 0) : "k. A."
    }
  ];

  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => {
        const fill =
          tile.percent == null ? colors.border : tile.percent >= 85 ? colors.danger : tile.percent >= 65 ? colors.warning : colors.primary;

        return (
          <View key={tile.label} style={[styles.tile, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.tileLabel, { color: colors.muted }]}>{tile.label}</Text>
            <Text numberOfLines={1} style={[styles.tileValue, { color: colors.text }]}>
              {tile.value}
            </Text>
            <View style={[styles.track, { backgroundColor: colors.input }]}>
              <View style={[styles.bar, { backgroundColor: fill, width: `${Math.max(tile.percent ?? 0, 3)}%` }]} />
            </View>
            <Text numberOfLines={1} style={[styles.tileSub, { color: colors.muted }]}>
              {tile.sub}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: radius.full,
    height: 6
  },
  card: {
    gap: spacing.md
  },
  fact: {
    borderRadius: radius.sm,
    gap: 1,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
    width: "48%"
  },
  factLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  factValue: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  hint: {
    ...typography.meta
  },
  meta: {
    ...typography.meta
  },
  name: {
    ...typography.section
  },
  tile: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
    width: "48%"
  },
  tileLabel: {
    ...typography.overline
  },
  tileSub: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  tileValue: {
    ...typography.title
  },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between"
  },
  titleBlock: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  top: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md

  },
  track: {
    borderRadius: radius.full,
    height: 6,
    overflow: "hidden"
  }
});
