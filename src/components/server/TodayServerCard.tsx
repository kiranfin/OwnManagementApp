import { View } from "react-native";
import { useMonitoredServices, useServerOverview } from "../../hooks/useServer";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerOverview } from "../../types";
import { formatPercent, HETZNER_STATUS, serviceMeta, serviceStatus } from "../../utils/server";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { StatusPill, statusToneColors } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { usageFill } from "./ServerOverviewCards";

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
  const tokens = useTokens();
  const overview = useServerOverview();
  const services = useMonitoredServices();

  if (!overview.data) return null;

  const { server, system } = overview.data;
  const status = server ? (HETZNER_STATUS[server.status] ?? HETZNER_STATUS.unknown) : null;
  const subtitle = server ? `${server.type.name}, ${server.location.city}` : system.hostname;
  const list = [...(services.data ?? [])].sort((a, b) => rank(a) - rank(b));
  const shown = list.slice(0, BACKEND_LIMIT);
  const rest = list.length - shown.length;

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text numberOfLines={1} variant="h5">
            {server?.name ?? "Server"}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {subtitle}
          </Text>
        </View>
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
        <ChevronRight color={tokens.inkFaint} size={18} />
      </View>

      <View className="flex-row gap-2">
        {usage(overview.data).map((item) => (
          <View className="flex-1 gap-1.5 rounded-sm bg-surface-sunken px-2.5 py-2" key={item.label}>
            <View className="gap-px">
              <Text tone="muted" variant="caption">
                {item.label}
              </Text>
              <Text numberOfLines={1} tabular variant="h6">
                {item.percent != null ? formatPercent(item.percent) : "k. A."}
              </Text>
            </View>
            <View className="h-1 overflow-hidden rounded-full bg-surface">
              <View className="h-1 rounded-full" style={{ backgroundColor: usageFill(item.percent, tokens), width: `${Math.max(item.percent ?? 0, 3)}%` }} />
            </View>
          </View>
        ))}
      </View>

      <View className="gap-2 border-t border-line pt-3">
        <View className="flex-row items-center justify-between">
          <SectionTitle>Backends</SectionTitle>
          <Text tone="muted" variant="bodyS">
            {services.isError ? "Nicht verfügbar" : backendSummary(list)}
          </Text>
        </View>

        {shown.map((service) => {
          const state = serviceStatus(service);
          const tone = statusToneColors(state.tone, tokens);

          return (
            <View className="min-h-10 flex-row items-center gap-3" key={service.id}>
              <View className="ml-1 size-2.5 rounded-full" style={{ backgroundColor: tone.fill }} />
              <View className="min-w-0 flex-1 gap-px">
                <Text numberOfLines={1} variant="body">
                  {service.name}
                </Text>
                <Text numberOfLines={1} tone={service.status === "offline" ? "danger" : "muted"} variant="bodyS">
                  {serviceMeta(service)}
                </Text>
              </View>
              <StatusPill label={state.label} tone={state.tone} />
            </View>
          );
        })}

        {rest > 0 ? (
          <Text tone="muted" variant="bodyS">{`und ${rest} ${rest === 1 ? "weiteres Backend" : "weitere Backends"}`}</Text>
        ) : null}
      </View>
    </Card>
  );
}
