import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerView } from "../../types";
import { groupByServer } from "../../utils/server";
import { ChevronDown } from "../ui/icons";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { BackendRow } from "./BackendRow";
import { ServerTag } from "./ServerRows";

function groupState(server: ServerView, services: MonitoredService[]) {
  const unknown = services.some((service) => service.reason === "agent_offline");
  if (unknown) return { label: "Agent weg", tone: "warning" as const };
  if (server.counts.offline) return { label: `${server.counts.offline} offline`, tone: "danger" as const };
  if (!services.length) return { label: "Keine Backends", tone: "muted" as const };
  return { label: `${server.counts.online + server.counts.slow} online`, tone: "success" as const };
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
