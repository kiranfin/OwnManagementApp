import { View } from "react-native";
import { useServerOverview } from "../../hooks/useServer";
import { ServerOverview } from "../../types";
import { formatPercent, heroCount, serverUsage } from "../../utils/server";
import { serviceStatus } from "../../utils/serviceText";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Text } from "../ui/Text";

const TONE = "ink";

/** "2 Server, CPU 12 % und 4 %", or the first problem: "CoC Tracker offline, kiranfin" or "Survival: Voll, kiranfin". */
export function serverCaption(overview: ServerOverview) {
  const offline = overview.services.find((service) => service.status === "offline");
  const server = (id: string) => overview.servers.find((entry) => entry.id === id);
  if (offline) return `${offline.name} offline, ${server(offline.serverId)?.name ?? "Server"}`;

  const gone = overview.servers.find((entry) => entry.agent.state === "stale");
  if (gone) return `Agent auf ${gone.name} weg`;

  const warned = overview.services.find((service) => service.status === "warning");
  if (warned) return `${warned.name}: ${serviceStatus(warned).label}, ${server(warned.serverId)?.name ?? "Server"}`;

  const cpu = overview.servers.map((entry) => serverUsage(entry.live).cpu).filter((value): value is number => value !== null);
  const load = cpu.length ? `, CPU ${cpu.map((value) => formatPercent(value)).join(" und ")}` : "";
  return `${overview.servers.length} Server${load}`;
}

/**
 * Server tile on Heute, half width next to the watchlist: how many backends are online over all servers and a line
 * about the load or the first problem. The dot turns red when a backend is offline and amber when an agent is gone.
 * Renders nothing while loading, when the overview fails and for a user who has not added a server yet.
 */
export function TodayServerWidget({ onPress }: { onPress: () => void }) {
  const overview = useServerOverview();

  if (!overview.data?.servers.length) return null;

  const { summary } = overview.data;
  const count = heroCount(summary);
  const caption = serverCaption(overview.data);
  const dot = summary.offline ? "bg-danger" : summary.online + summary.slow < summary.total ? "bg-warning" : "bg-success";

  return (
    <TodayWidget accessibilityLabel={`Server: ${count} Backends online, ${caption}`} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader right={<View className={`size-2.5 rounded-full ${dot}`} />} title="Server" tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} tabular variant="h3">
          {count}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="bodyS">
          Backends online
        </Text>
      </View>
      <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="caption">
        {caption}
      </Text>
    </TodayWidget>
  );
}
