import { View } from "react-native";
import { useMonitoredServices, useServerOverview } from "../../hooks/useServer";
import { ServerOverview } from "../../types";
import { formatPercent } from "../../utils/server";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Text } from "../ui/Text";

const TONE = "ink";

function share(part: number | null | undefined, total: number | null | undefined) {
  return part != null && total ? Math.min(100, (part / total) * 100) : null;
}

/** "CPU 12 %, RAM 48 %" for the last line. */
function loadLine(overview: ServerOverview) {
  const { cpuPercent, memory } = overview.system;
  const ram = memory ? share(memory.totalBytes - memory.availableBytes, memory.totalBytes) : null;
  return `CPU ${cpuPercent != null ? formatPercent(cpuPercent) : "k. A."}, RAM ${ram != null ? formatPercent(ram) : "k. A."}`;
}

/**
 * Server tile on Heute, half width next to the watchlist: how many backends are online and the load.
 * The dot turns red as soon as one backend is offline. Only for owners, the caller checks access first.
 * Renders nothing while loading or when the overview fails.
 */
export function TodayServerWidget({ onPress }: { onPress: () => void }) {
  const overview = useServerOverview();
  const services = useMonitoredServices();

  if (!overview.data) return null;

  const active = (services.data ?? []).filter((service) => service.enabled);
  const online = active.filter((service) => service.status === "online").length;
  const offline = active.some((service) => service.status === "offline");
  const count = services.isError ? "k. A." : `${online} / ${active.length}`;
  const caption = services.isError ? "Backends nicht verfügbar" : "Backends online";

  return (
    <TodayWidget accessibilityLabel={`Server: ${count} ${caption}${offline ? ", ein Backend ist offline" : ""}`} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader right={<View className={`size-2.5 rounded-full ${offline ? "bg-danger" : "bg-success"}`} />} title={overview.data.server?.name ?? "Server"} tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} tabular variant="h3">
          {count}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="bodyS">
          {caption}
        </Text>
      </View>
      <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="caption">
        {loadLine(overview.data)}
      </Text>
    </TodayWidget>
  );
}
