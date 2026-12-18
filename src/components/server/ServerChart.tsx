import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { useServerMetrics } from "../../hooks/useServer";
import { useTokens } from "../../theme/useTokens";
import { ServerMetricRange } from "../../types";
import { Text } from "../ui/Text";
import { LoadingIndicator } from "../ui/LoadingIndicator";

const CHART_HEIGHT = 110;
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const RANGES: { label: string; value: ServerMetricRange }[] = [
  { label: "1 h", value: "1h" },
  { label: "24 h", value: "24h" },
  { label: "7 T", value: "7d" }
];

function formatTick(time: number, range: ServerMetricRange) {
  const date = new Date(time);
  if (range === "7d") return `${WEEKDAYS[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.`;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function RangeChips({ onChange, value }: { onChange: (range: ServerMetricRange) => void; value: ServerMetricRange }) {
  return (
    <View accessibilityLabel="Zeitraum" className="flex-row gap-1.5">
      {RANGES.map((range) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: range.value === value }}
          className={`h-11 min-w-11 items-center justify-center rounded-full px-2.5 active:opacity-70 ${range.value === value ? "bg-accent-soft" : "bg-surface-sunken"}`}
          key={range.value}
          onPress={() => onChange(range.value)}
        >
          <Text tone={range.value === value ? "accent" : "soft"} variant="labelS">
            {range.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** CPU and RAM of one server in percent (the axis is fixed at 0 to 100), with the range chips 1 h, 24 h and 7 T. */
export function ServerChart({ serverId }: { serverId: string }) {
  const tokens = useTokens();
  const [range, setRange] = useState<ServerMetricRange>("24h");
  const [width, setWidth] = useState(0);
  const metrics = useServerMetrics(serverId, range);

  const cpu = metrics.data?.series.find((series) => series.key === "cpu")?.points ?? [];
  const mem = metrics.data?.series.find((series) => series.key === "mem")?.points ?? [];
  const first = cpu[0]?.[0] ?? 0;
  const last = cpu[cpu.length - 1]?.[0] ?? 1;

  const toPath = (points: [number, number][]) =>
    points
      .map(([time, value], index) => {
        const x = last > first ? ((time - first) / (last - first)) * width : 0;
        const y = CHART_HEIGHT - 4 - (Math.min(100, Math.max(0, value)) / 100) * (CHART_HEIGHT - 8);
        return `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");

  const empty = !metrics.isLoading && metrics.data && !cpu.length;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <Text tone="soft" variant="labelS">
          CPU und RAM
        </Text>
        <RangeChips onChange={setRange} value={range} />
      </View>

      {metrics.isError && !metrics.data ? (
        <Text className="text-center" tone="danger" variant="bodyS">
          {metrics.error.message}
        </Text>
      ) : (
        <View
          accessibilityLabel="CPU und RAM, Verlauf"
          accessibilityRole="image"
          onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))}
          style={{ height: CHART_HEIGHT }}
        >
          {width ? (
            <Svg height={CHART_HEIGHT} width={width}>
              <Line stroke={tokens.line} strokeDasharray="3 4" strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT / 2} y2={CHART_HEIGHT / 2} />
              <Line stroke={tokens.line} strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT - 0.5} y2={CHART_HEIGHT - 0.5} />
              {mem.length > 1 ? <Path d={toPath(mem)} fill="none" stroke={tokens.success} strokeLinejoin="round" strokeWidth={2} /> : null}
              {cpu.length > 1 ? <Path d={toPath(cpu)} fill="none" stroke={tokens.accent} strokeLinejoin="round" strokeWidth={2} /> : null}
            </Svg>
          ) : null}
          {metrics.isLoading ? (
            <View className="absolute inset-0 items-center justify-center">
              <LoadingIndicator />
            </View>
          ) : null}
          {empty ? (
            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-center" tone="muted" variant="bodyS">
                Noch keine Daten für diesen Zeitraum
              </Text>
            </View>
          ) : null}
        </View>
      )}

      {cpu.length ? (
        <View className="-mt-1 flex-row justify-between">
          <Text tabular tone="muted" variant="caption">
            {formatTick(first, range)}
          </Text>
          <Text tabular tone="muted" variant="caption">
            {formatTick((first + last) / 2, range)}
          </Text>
          <Text tone="muted" variant="caption">
            jetzt
          </Text>
        </View>
      ) : null}

      <View className="flex-row gap-4">
        <View className="flex-row items-center gap-1.5">
          <View className="h-[3px] w-3 rounded-full bg-accent" />
          <Text tone="soft" variant="caption">
            CPU
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-[3px] w-3 rounded-full bg-success" />
          <Text tone="soft" variant="caption">
            RAM
          </Text>
        </View>
      </View>
    </View>
  );
}
