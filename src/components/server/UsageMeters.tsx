import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ServerView } from "../../types";
import { formatBytes, serverUsage, usageTone } from "../../utils/server";
import { Text } from "../ui/Text";

type Meter = { detail: string; label: string; percent: number | null };

function meters(server: ServerView): Meter[] {
  const { live } = server;
  const usage = serverUsage(live);
  const of = (used: number | null | undefined, total: number | null | undefined, digits: number) =>
    used != null && total ? `${formatBytes(used, digits)} von ${formatBytes(total, digits)}` : "k. A.";

  return [
    { detail: live?.load != null ? `Last ${live.load.toFixed(2).replace(".", ",")}` : server.info?.cpuCount ? `${server.info.cpuCount} vCPU` : "k. A.", label: "CPU", percent: usage.cpu },
    { detail: of(live?.memUsed, live?.memTotal, 1), label: "RAM", percent: usage.ram },
    { detail: of(live?.diskUsed, live?.diskTotal, 0), label: "Platte", percent: usage.disk }
  ];
}

/** CPU, RAM and disk as bars with their absolute values. The bar turns amber from 65 percent and red from 85. */
export function UsageMeters({ server }: { server: ServerView }) {
  const tokens = useTokens();
  const color = { accent: tokens.accent, danger: tokens.danger, warning: tokens.warning };

  return (
    <View className="gap-3.5">
      {meters(server).map((meter) => (
        <View className="gap-1.5" key={meter.label}>
          <View className="flex-row items-baseline justify-between gap-3">
            <Text variant="labelS">{meter.label}</Text>
            <Text className="shrink" numberOfLines={1} tabular tone="muted" variant="bodyS">
              {meter.percent != null ? `${meter.detail}, ${Math.round(meter.percent)} %` : meter.detail}
            </Text>
          </View>
          <View
            accessibilityLabel={meter.percent != null ? `${meter.label} ${Math.round(meter.percent)} Prozent` : `${meter.label} unbekannt`}
            accessibilityRole="progressbar"
            className="h-2 overflow-hidden rounded-full bg-surface-sunken"
          >
            <View className="h-full rounded-full" style={{ backgroundColor: color[usageTone(meter.percent)], width: `${Math.round(meter.percent ?? 0)}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}
