import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { useServerMetrics } from "../../hooks/useServer";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography, overlay } from "../../theme/tokens";
import { ServerMetricRange, ServerMetrics, ServerMetricType } from "../../types";
import { Card } from "../ui/Card";
import { fonts } from "../../theme/fonts";

const CHART_HEIGHT = 132;
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const RANGES: { id: ServerMetricRange; label: string }[] = [
  { id: "1h", label: "1 h" },
  { id: "24h", label: "24 h" },
  { id: "7d", label: "7 T" }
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
  const colors = useThemeColors();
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
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Verlauf</Text>
        <View style={styles.ranges}>
          {RANGES.map((option) => {
            const active = option.id === range;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={option.id}
                onPress={() => setRange(option.id)}
                style={[styles.rangeChip, { backgroundColor: active ? colors.text : colors.input }]}
              >
                <Text style={[styles.rangeLabel, { color: active ? colors.card : colors.textSoft }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.segmented, { backgroundColor: colors.input }]}>
        {TYPES.map((option) => {
          const active = option.id === type;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={option.id}
              onPress={() => setType(option.id)}
              style={[styles.segment, active && [styles.segmentActive, { backgroundColor: colors.card }]]}
            >
              <Text style={[styles.segmentLabel, { color: active ? colors.text : colors.muted }]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {!hetznerConfigured ? (
        <Text style={[styles.message, { color: colors.muted }]}>
          Für den Verlauf braucht das Backend einen HETZNER_API_TOKEN.
        </Text>
      ) : metrics.isError && !data ? (
        <Text style={[styles.message, { color: colors.dangerText }]}>{metrics.error.message}</Text>
      ) : (
        <>
          <View style={styles.legend}>
            {(data ?? []).map((series, index) => (
              <View key={series.key} style={styles.legendItem}>
                <View style={[styles.legendLine, { backgroundColor: index === 0 ? colors.accentText : colors.warning }]} />
                <Text style={[styles.legendLabel, { color: colors.textSoft }]}>{SERIES_LABEL[series.key]}</Text>
              </View>
            ))}
            {primaryValues.length ? (
              <Text style={[styles.summary, { color: colors.muted }]}>
                {`Ø ${formatNumber(average)} ${unit} · Spitze ${formatNumber(peak)} ${unit}`}
              </Text>
            ) : null}
          </View>

          <View onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))} style={styles.chart}>
            {width ? (
              <Svg height={CHART_HEIGHT} width={width}>
                <Line stroke={colors.border} strokeWidth={1} x1={0} x2={width} y1={0.5} y2={0.5} />
                <Line stroke={colors.border} strokeDasharray="3 4" strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT / 2} y2={CHART_HEIGHT / 2} />
                <Line stroke={colors.border} strokeWidth={1} x1={0} x2={width} y1={CHART_HEIGHT - 0.5} y2={CHART_HEIGHT - 0.5} />
                {areaPrimary ? <Path d={areaPrimary} fill={colors.primary} fillOpacity={0.16} /> : null}
                {lineSecondary ? <Path d={lineSecondary} fill="none" stroke={colors.warning} strokeLinejoin="round" strokeWidth={2} /> : null}
                {linePrimary ? <Path d={linePrimary} fill="none" stroke={colors.accentText} strokeLinejoin="round" strokeWidth={2} /> : null}
              </Svg>
            ) : null}
            <Text style={[styles.axisLabel, styles.axisTop, { backgroundColor: colors.card, color: colors.muted }]}>
              {`${formatNumber(max)} ${unit}`}
            </Text>
            <Text style={[styles.axisLabel, styles.axisMid, { backgroundColor: colors.card, color: colors.muted }]}>
              {`${formatNumber(max / 2)} ${unit}`}
            </Text>
            {metrics.isLoading || (metrics.isFetching && !data) ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.accentText} />
              </View>
            ) : null}
            {!metrics.isLoading && data && !primary.length ? (
              <View style={styles.loading}>
                <Text style={[styles.message, { color: colors.muted }]}>Noch keine Daten für diesen Zeitraum</Text>
              </View>
            ) : null}
          </View>

          {primary.length ? (
            <View style={styles.ticks}>
              <Text style={[styles.tick, { color: colors.muted }]}>{formatTick(first, range)}</Text>
              <Text style={[styles.tick, { color: colors.muted }]}>{formatTick((first + last) / 2, range)}</Text>
              <Text style={[styles.tick, { color: colors.muted }]}>jetzt</Text>
            </View>
          ) : null}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  axisLabel: {
    borderRadius: 6,
    fontSize: 12,
    fontFamily: fonts.medium,
    overflow: "hidden",
    paddingHorizontal: 4,
    position: "absolute",
    right: 0
  },
  axisMid: {
    top: CHART_HEIGHT / 2 - 10
  },
  axisTop: {
    top: 4
  },
  card: {
    gap: spacing.md
  },
  chart: {
    height: CHART_HEIGHT
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  legend: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14
  },
  legendItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  legendLine: {
    borderRadius: 2,
    height: 3,
    width: 10
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center"
  },
  message: {
    ...typography.meta,
    textAlign: "center"
  },
  rangeChip: {
    borderRadius: radius.full,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: spacing.md
  },
  rangeLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  ranges: {
    flexDirection: "row",
    gap: 6
  },
  segment: {
    alignItems: "center",
    borderRadius: 9,
    flex: 1,
    height: 36,
    justifyContent: "center"
  },
  segmentActive: {
    elevation: 1,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  segmentLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  segmented: {
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.xs,
    padding: spacing.xs
  },
  summary: {
    fontSize: 12,
    fontFamily: fonts.medium,
    marginLeft: "auto"
  },
  tick: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  ticks: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: -4
  },
  title: {
    ...typography.section
  }
});
