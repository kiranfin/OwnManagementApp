import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService } from "../../types";
import { isServiceKind } from "../../utils/checkKinds";
import { DetailRow, DetailStat } from "../../utils/serviceDetails";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";
import { checkColor } from "./CheckStrip";

const CHART_HEIGHT = 84;
const MIN_BAR_PERCENT = 12;

/** Three numbers next to each other, divided by hairlines. */
export function DetailStats({ stats }: { stats: DetailStat[] }) {
  return (
    <View className="flex-row">
      {stats.map((stat, index) => (
        <View className={`flex-1 gap-0.5 ${index > 0 ? "border-l border-line pl-3.5" : ""}`} key={stat.label}>
          <Text tabular variant="h4">
            {stat.value}
          </Text>
          <Text tone="muted" variant="caption">
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ChartFrame({ caption, children, label, end }: { caption: string; children: React.ReactNode; end?: string; label: string }) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text tone="muted" variant="caption">
          {caption}
        </Text>
        {end ? (
          <Text tabular tone="muted" variant="caption">
            {end}
          </Text>
        ) : null}
      </View>
      <View accessibilityLabel={label} accessible className="flex-row items-end gap-[3px] rounded-sm bg-paper p-2.5" style={{ height: CHART_HEIGHT }}>
        {children}
      </View>
    </View>
  );
}

/** Minecraft: the highest player count of each of the last 24 hours. */
function PlayerBars({ hours }: { hours: number[] }) {
  const tokens = useTokens();
  const max = Math.max(1, ...hours);

  return (
    <ChartFrame caption="Spieler in den letzten 24 Stunden" end={`max. ${Math.max(...hours, 0)}`} label={`Spieler pro Stunde, höchstens ${Math.max(...hours, 0)}`}>
      {hours.map((count, index) => (
        <View className="flex-1 rounded-[2px]" key={index} style={{ backgroundColor: tokens.accent, height: `${Math.max(MIN_BAR_PERCENT, (count / max) * 100)}%`, opacity: count > 0 ? 0.85 : 0.25 }} />
      ))}
    </ChartFrame>
  );
}

/** Response time of the last checks, a failed one fills the whole bar. Units and containers have no time, only the state. */
function CheckBars({ service }: { service: MonitoredService }) {
  const tokens = useTokens();
  const bars = service.recent;
  const flat = isServiceKind(service.kind);
  const maxLatency = Math.max(100, ...bars.map((check) => check.latencyMs ?? 0));

  return (
    <ChartFrame
      caption={flat ? `Die letzten ${bars.length} Prüfungen` : `Antwortzeit der letzten ${bars.length} Prüfungen`}
      label={`${flat ? "Ergebnisse" : "Antwortzeiten"} der letzten ${bars.length} Prüfungen`}
    >
      {bars.map((check) => (
        <View
          className="flex-1 rounded-[2px]"
          key={check.checkedAt}
          style={{
            backgroundColor: check.state === "fail" ? tokens.danger : check.state === "slow" ? checkColor("slow", tokens) : tokens.accent,
            height: check.state === "fail" || flat ? "100%" : `${Math.max(MIN_BAR_PERCENT, ((check.latencyMs ?? 0) / maxLatency) * 100)}%`,
            opacity: check.state === "fail" ? 1 : 0.8
          }}
        />
      ))}
    </ChartFrame>
  );
}

/** The chart of the kind: players per hour for a Minecraft server with history, the checks for everything else. */
export function DetailChart({ service }: { service: MonitoredService }) {
  if (service.kind === "minecraft" && service.players24h?.length) return <PlayerBars hours={service.players24h} />;
  return <CheckBars service={service} />;
}

/** Label and value rows of the facts the last check found. */
export function DetailRows({ rows }: { rows: DetailRow[] }) {
  return (
    <>
      {rows.map((row) => (
        <View className="min-h-[46px] flex-row items-center justify-between gap-3 border-b border-line" key={row.label}>
          <Text tone="muted" variant="bodyS">
            {row.label}
          </Text>
          <Text className="shrink text-right" numberOfLines={2} variant="labelS">
            {row.value}
          </Text>
        </View>
      ))}
    </>
  );
}

/** Shown while the agent is too old for the kind: the way out is a new install, not a retry. */
export function AgentOutdatedHint({ onReinstall }: { onReinstall: () => void }) {
  return (
    <View className="gap-2 rounded-md bg-warning-soft p-3.5">
      <Text tone="warning" variant="bodyS">
        Der Agent auf diesem Server ist noch zu alt für diesen Typ. Installiere ihn neu, dann wird geprüft.
      </Text>
      <Button onPress={onReinstall} variant="secondary">
        Agent neu installieren
      </Button>
    </View>
  );
}
