import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { useServerMetrics } from "../../hooks/useServer";
import { useTokens } from "../../theme/useTokens";
import { ServerMetricRange, ServerMetrics, ServerMetricType } from "../../types";
import { Card } from "../ui/Card";
import { Chip, ChipRow } from "../ui/Chip";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";

const CHART_HEIGHT = 132;
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const RANGES: { label: string; value: ServerMetricRange }[] = [
  { label: "1 h", value: "1h" },
  { label: "24 h", value: "24h" },
  { label: "7 Tage", value: "7d" }
];

const TYPES: { id: ServerMetricType; label: string }[] = [
  { id: "cpu", label: "CPU" },
  { id: "network", label: "Netzwerk" },
  { id: "disk", label: "Disk" }
];

const SERIES_LABEL: Record<string, string> = {
  cpu: "CPU",
  in: "Eingehend",
  out: "Ausgehend",
  read: "Lesen",
  write: "Schreiben"
};

/** Values in display units: percent, Mbit/s or MB/s. */
function toDisplay(metrics: ServerMetrics) {
  const factor = metrics.type === "network" ? 8 / 1_000_000 : metrics.type === "disk" ? 1 / (1024 * 1024) : 1;
  return metrics.series.map((series) => ({
    key: series.key,
    points: series.points.map(([time, value]) => [time, value * factor] as [number, number])
  }));
}

function unitOf(type: ServerMetricType) {
  return type === "cpu" ? "%" : type === "network" ? "Mbit/s" : "MB/s";
}

/** Hetzner may report CPU above 100 on multi core servers, so the axis grows in steps of 100 when it has to. */
function axisMax(type: ServerMetricType, peak: number) {
  if (type === "cpu") return peak <= 100 ? 100 : Math.ceil(peak / 100) * 100;
  if (peak <= 0) return 1;
  const raw = peak * 1.2;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((candidate) => candidate * magnitude >= raw) ?? 10;
  return step * magnitude;
}

function formatNumber(value: number) {
  return (value >= 10 ? Math.round(value).toString() : value.toFixed(1)).replace(".", ",");
}

function formatTick(time: number, range: ServerMetricRange) {
  const date = new Date(time);
  if (range === "7d") return `${WEEKDAYS[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.`;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function MetricsChart({ hetznerConfigured }: { hetznerConfigured: boolean }) {
  const tokens = useTokens();
  const [type, setType] = useState<ServerMetricType>("cpu");
  const [range, setRange] = useState<ServerMetricRange>("24h");
  const [width, setWidth] = useState(0);
  const metrics = useServerMetrics(type, range, hetznerConfigured);

  const data = metrics.data && metrics.data.type === type ? toDisplay(metrics.data) : null;
  const primary = data?.[0]?.points ?? [];
  const values = data?.flatMap((series) => series.points.map(([, value]) => value)) ?? [];
  const peakAll = values.length ? Math.max(...values) : 0;
  const max = axisMax(type, peakAll);
  const unit = unitOf(type);

  const first = primary[0]?.[0] ?? 0;
  const last = primary[primary.length - 1]?.[0] ?? 1;
  const toPath = (points: [number, number][]) =>
    points
      .map(([time, value], index) => {
        const x = last > first ? ((time - first) / (last - first)) * width : 0;
        const y = CHART_HEIGHT - 1 - (Math.min(value, max) / max) * (CHART_HEIGHT - 2);
        return `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");

  const linePrimary = primary.length > 1 && width ? toPath(primary) : "";
  const areaPrimary = linePrimary ? `${linePrimary} L${width} ${CHART_HEIGHT} L0 ${CHART_HEIGHT} Z` : "";
  const secondary = data?.[1];
  const lineSecondary = secondary && secondary.points.length > 1 && width ? toPath(secondary.points) : "";

  const primaryValues = primary.map(([, value]) => value);
  const average = primaryValues.length ? primaryValues.reduce((sum, value) => sum + value, 0) / primaryValues.length : 0;
  const peak = primaryValues.length ? Math.max(...primaryValues) : 0;

  return (
    <Card>
      <Text variant="h5">Verlauf</Text>

      <Segmented onChange={setRange} options={RANGES} value={range} />

      <ChipRow>
        {TYPES.map((option) => (
          <Chip active={option.id === type} key={option.id} label={option.label} onPress={() => setType(option.id)} />
        ))}
      </ChipRow>

      {!hetznerConfigured ? (
        <Text className="text-center" tone="muted" variant="bodyS">
          Für den Verlauf braucht das Backend einen HETZNER_API_TOKEN.
        </Text>
      ) : metrics.isError && !data ? (
        <Text className="text-center" tone="danger" variant="bodyS">
          {metrics.error.message}
        </Text>
      ) : (
        <>
          <View className="flex-row flex-wrap items-center gap-3.5">
            {(data ?? []).map((series, index) => (
              <View className="flex-row items-center gap-1.5" key={series.key}>
                <View className={`h-[3px] w-2.5 rounded-full ${index === 0 ? "bg-accent" : "bg-warning"}`} />
                <Text tone="soft" variant="caption">
                  {SERIES_LABEL[series.key]}
                </Text>
              </View>
            ))}
            {primaryValues.length ? (
              <Text className="ml-auto" tabular tone="muted" variant="caption">
                {`Ø ${formatNumber(average)} ${unit}, Spitze ${formatNumber(peak)} ${unit}`}
              </Text>
            ) : null}
          </View>

          <View onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))} style={{ height: CHART_HEIGHT }}>
            {width ? (
              <Svg height={CHART_HEIGHT} width={width}>
                <Line stroke={tokens.line} strokeWidth={1} x1={0} x2={width} y1={0.5} y2={0.5} />
                <Line stroke={tokens.line} strokeDasharray="3 4" strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT / 2} y2={CHART_HEIGHT / 2} />
                <Line stroke={tokens.line} strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT - 0.5} y2={CHART_HEIGHT - 0.5} />
                {areaPrimary ? <Path d={areaPrimary} fill={tokens.accent} fillOpacity={0.16} /> : null}
                {lineSecondary ? <Path d={lineSecondary} fill="none" stroke={tokens.warning} strokeLinejoin="round" strokeWidth={2} /> : null}
                {linePrimary ? <Path d={linePrimary} fill="none" stroke={tokens.accent} strokeLinejoin="round" strokeWidth={2} /> : null}
              </Svg>
            ) : null}
            <Text className="absolute right-0 top-1 rounded-xs bg-surface px-1" tabular tone="muted" variant="caption">
              {`${formatNumber(max)} ${unit}`}
            </Text>
            <Text className="absolute right-0 rounded-xs bg-surface px-1" style={{ top: CHART_HEIGHT / 2 - 10 }} tabular tone="muted" variant="caption">
              {`${formatNumber(max / 2)} ${unit}`}
            </Text>
            {metrics.isLoading || (metrics.isFetching && !data) ? (
              <View className="absolute inset-0 items-center justify-center">
                <ActivityIndicator color={tokens.accentText} />
              </View>
            ) : null}
            {!metrics.isLoading && data && !primary.length ? (
              <View className="absolute inset-0 items-center justify-center">
                <Text className="text-center" tone="muted" variant="bodyS">
                  Noch keine Daten für diesen Zeitraum
                </Text>
              </View>
            ) : null}
          </View>

          {primary.length ? (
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
        </>
      )}
    </Card>
  );
}
