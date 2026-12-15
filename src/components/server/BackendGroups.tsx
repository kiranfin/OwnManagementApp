import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerView } from "../../types";
import { formatPercent, groupByServer, serviceMeta, serviceStatus } from "../../utils/server";
import { ChevronDown } from "../ui/icons";
import { statusToneColors } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { CheckStrip } from "./CheckStrip";
import { ServerTag } from "./ServerRows";

const STRIP_LENGTH = 12;

function groupState(server: ServerView, services: MonitoredService[]) {
  const unknown = services.some((service) => service.reason === "agent_offline");
  if (unknown) return { label: "Agent weg", tone: "warning" as const };
  if (server.counts.offline) return { label: `${server.counts.offline} offline`, tone: "danger" as const };
  if (!services.length) return { label: "Keine Backends", tone: "muted" as const };
  return { label: `${server.counts.online + server.counts.slow} online`, tone: "success" as const };
}

function BackendRow({ onOpen, service, first }: { first: boolean; onOpen: (service: MonitoredService) => void; service: MonitoredService }) {
  const tokens = useTokens();
  const status = serviceStatus(service);
  const dot = statusToneColors(status.tone, tokens).fill;
  const uptime = service.uptime24h != null ? formatPercent(service.uptime24h, service.uptime24h === 100 ? 0 : 1) : service.status === "unknown" ? "n/a" : "Neu";

  return (
    <Pressable
      accessibilityLabel={`${service.name}, ${status.label}`}
      accessibilityRole="button"
      className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70 ${first ? "" : "border-t border-line"}`}
      onPress={() => onOpen(service)}
    >
      <View className="size-[9px] rounded-full" style={{ backgroundColor: dot }} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {service.name}
        </Text>
        <Text numberOfLines={1} tone={service.status === "offline" ? "danger" : "muted"} variant="bodyS">
          {serviceMeta(service)}
        </Text>
      </View>
      <View className="w-[58px]">
        <CheckStrip length={STRIP_LENGTH} service={service} />
      </View>
      <Text className="w-11 text-right" tabular tone="muted" variant="labelS">
        {uptime}
      </Text>
    </Pressable>
  );
}

type BackendGroupsProps = { onOpen: (service: MonitoredService) => void; servers: ServerView[]; services: MonitoredService[] };

/** The backends grouped by the server they run on. A group folds in and out, the header says how that server is doing. */
export function BackendGroups({ onOpen, servers, services }: BackendGroupsProps) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <SectionTitle>Backends</SectionTitle>
        <Text className="mr-1" tone="muted" variant="caption">
          Letzte 12 Prüfungen, Uptime 24 h
        </Text>
      </View>
      {groupByServer(services, servers).map(({ server, services: items }) => {
        const open = !closed[server.id];
        const state = groupState(server, items);

        return (
          <View className="overflow-hidden rounded-md border border-line bg-surface" key={server.id}>
            <Pressable
              accessibilityLabel={`${server.name}, ${state.label}`}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              className="min-h-12 flex-row items-center gap-2.5 bg-surface-sunken px-3.5 py-3 active:opacity-70"
              onPress={() => setClosed((current) => ({ ...current, [server.id]: open }))}
            >
              <ServerTag server={server} size={22} />
              <Text className="flex-1" numberOfLines={1} variant="labelS">
                {server.name}
              </Text>
              <Text tone={state.tone} variant="caption">
                {state.label}
              </Text>
              <GroupChevron open={open} />
            </Pressable>
            {open ? items.map((service, index) => <BackendRow first={index === 0} key={service.id} onOpen={onOpen} service={service} />) : null}
          </View>
        );
      })}
    </View>
  );
}

function GroupChevron({ open }: { open: boolean }) {
  const tokens = useTokens();
  return (
    <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
      <ChevronDown color={tokens.inkMuted} size={18} />
    </View>
  );
}
