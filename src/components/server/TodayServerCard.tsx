import { StyleSheet, Text, View } from "react-native";
import { useMonitoredServices, useServerOverview } from "../../hooks/useServer";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { MonitoredService, ServerOverview } from "../../types";
import { formatPercent, HETZNER_STATUS, serviceMeta, serviceStatus } from "../../utils/server";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { StatusPill, statusToneColors } from "../ui/StatusPill";
import { SectionTitle } from "../ui/Typography";
import { fonts } from "../../theme/fonts";

const BACKEND_LIMIT = 4;

function share(part: number | null | undefined, total: number | null | undefined) {
  return part != null && total ? Math.min(100, (part / total) * 100) : null;
}

/** CPU, RAM and disk in percent for the three small bars. */
function usage(overview: ServerOverview) {
  const { memory, disk, cpuPercent } = overview.system;
  return [
    { label: "CPU", percent: cpuPercent },
    { label: "RAM", percent: memory ? share(memory.totalBytes - memory.availableBytes, memory.totalBytes) : null },
    { label: "Platte", percent: disk ? share(disk.totalBytes - disk.freeBytes, disk.totalBytes) : null }
  ];
}

/** Offline first, then disturbed, then the rest in the order of the backend list. */
function rank(service: MonitoredService) {
  if (service.status === "offline") return 0;
  if (service.status === "slow") return 1;
  return 2;
}

function backendSummary(services: MonitoredService[]) {
  const active = services.filter((service) => service.enabled);
  const online = active.filter((service) => service.status === "online").length;
  if (!services.length) return "Keine Backends";
  return `${online} von ${active.length} online`;
}

/**
 * Server on Heute: the Hetzner server with status and load, and the monitored backends below it.
 * Only for owners, the caller checks access first. Renders nothing while loading or when the overview fails.
 */
export function TodayServerCard({ onPress }: { onPress: () => void }) {
  const colors = useThemeColors();
  const overview = useServerOverview();
  const services = useMonitoredServices();

  if (!overview.data) return null;

  const { server, system } = overview.data;
  const status = server ? (HETZNER_STATUS[server.status] ?? HETZNER_STATUS.unknown) : null;
  const subtitle = server ? `${server.type.name} · ${server.location.city}` : system.hostname;
  const list = [...(services.data ?? [])].sort((a, b) => rank(a) - rank(b));
  const shown = list.slice(0, BACKEND_LIMIT);
  const rest = list.length - shown.length;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {server?.name ?? "Server"}
          </Text>
          <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
            {subtitle}
          </Text>
        </View>
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
        <ChevronRight color={colors.muted} size={18} />
      </View>

      <View style={styles.usage}>
        {usage(overview.data).map((item) => {
          const fill =
            item.percent == null ? colors.border : item.percent >= 85 ? colors.danger : item.percent >= 65 ? colors.warning : colors.primary;

          return (
            <View key={item.label} style={[styles.usageTile, { backgroundColor: colors.input }]}>
              <View style={styles.usageTop}>
                <Text style={[styles.usageLabel, { color: colors.muted }]}>{item.label}</Text>
                <Text numberOfLines={1} style={[styles.usageValue, { color: colors.text }]}>
                  {item.percent != null ? formatPercent(item.percent) : "k. A."}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.card }]}>
                <View style={[styles.bar, { backgroundColor: fill, width: `${Math.max(item.percent ?? 0, 3)}%` }]} />
              </View>
            </View>
          );
        })}
      </View>

      <View style={[styles.backends, { borderColor: colors.border }]}>
        <View style={styles.backendHeader}>
          <SectionTitle>Backends</SectionTitle>
          <Text style={[styles.meta, { color: colors.muted }]}>
            {services.isError ? "Nicht verfügbar" : backendSummary(list)}
          </Text>
        </View>

        {shown.map((service) => {
          const state = serviceStatus(service);
          const tone = statusToneColors(state.tone, colors);

          return (
            <View key={service.id} style={styles.backendRow}>
              <View style={[styles.dot, { backgroundColor: tone.fill }]} />
              <View style={styles.backendText}>
                <Text numberOfLines={1} style={[styles.backendName, { color: colors.text }]}>
                  {service.name}
                </Text>
                <Text numberOfLines={1} style={[styles.meta, { color: service.status === "offline" ? colors.dangerText : colors.muted }]}>
                  {serviceMeta(service)}
                </Text>
              </View>
              <StatusPill label={state.label} tone={state.tone} />
            </View>
          );
        })}

        {rest > 0 ? (
          <Text style={[styles.meta, { color: colors.muted }]}>{`+ ${rest} ${rest === 1 ? "weiteres Backend" : "weitere Backends"}`}</Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  backendHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  backendName: {
    ...typography.body,
    fontFamily: fonts.semibold
  },
  backendRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 40
  },
  backendText: {
    flex: 1,
    gap: 1,
    minWidth: 0
  },
  backends: {
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    paddingTop: spacing.md
  },
  bar: {
    borderRadius: radius.full,
    height: 4
  },
  card: {
    gap: spacing.md,
    padding: 14
  },
  dot: {
    borderRadius: 5,
    height: 10,
    marginLeft: 4,
    width: 10
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  meta: {
    ...typography.meta
  },
  title: {
    ...typography.section
  },
  titleBlock: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  track: {
    borderRadius: radius.full,
    height: 4,
    overflow: "hidden"
  },
  usage: {
    flexDirection: "row",
    gap: spacing.sm
  },
  usageLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  usageTile: {
    borderRadius: radius.sm,
    flex: 1,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm
  },
  usageTop: {
    gap: 1
  },
  usageValue: {
    fontSize: 15,
    fontFamily: fonts.bold
  }
});
