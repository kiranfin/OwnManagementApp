import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography, overlay } from "../../theme/tokens";
import { WeatherHour } from "../../types";
import { formatMillimeters, formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Navigation2 } from "../ui/icons";
import { fonts } from "../../theme/fonts";

type Mode = "temp" | "rain" | "wind";

const modes: { id: Mode; label: string }[] = [
  { id: "temp", label: "Temperatur" },
  { id: "rain", label: "Regen" },
  { id: "wind", label: "Wind" }
];

const COLUMN = 48;
const CHART = 84;
const BAR_BOTTOM = 4;

const AnimatedPath = Animated.createAnimatedComponent(Path);

function hourLabel(hour: WeatherHour, index: number) {
  if (index === 0) return "Jetzt";
  const date = new Date(hour.time);
  if (date.getHours() === 0) return formatWeekdayShort(date);
  return `${date.getHours()} Uhr`;
}

function hourNumber(hour: WeatherHour) {
  return new Date(hour.time).getHours();
}

function maxBy(hours: WeatherHour[], value: (hour: WeatherHour) => number | null) {
  return hours.reduce<WeatherHour | null>((best, hour) => {
    const current = value(hour);
    if (current === null) return best;
    if (!best || current > (value(best) ?? -Infinity)) return hour;
    return best;
  }, null);
}

function summaryFor(mode: Mode, hours: WeatherHour[]) {
  if (mode === "temp") {
    const warmest = maxBy(hours, (hour) => hour.temperatureC);
    const coldest = maxBy(hours, (hour) => (typeof hour.temperatureC === "number" ? -hour.temperatureC : null));
    if (!warmest || !coldest) return "Keine Temperaturwerte";
    return `Bis ${Math.round(warmest.temperatureC ?? 0)}° gegen ${hourNumber(warmest)} Uhr, tiefster Wert ${Math.round(coldest.temperatureC ?? 0)}° gegen ${hourNumber(coldest)} Uhr`;
  }

  if (mode === "rain") {
    const total = hours.reduce((sum, hour) => sum + (hour.precipitationMm ?? 0), 0);
    const firstWet = hours.find((hour) => (hour.precipitationProbabilityPercent ?? 0) >= 50);
    if (!firstWet || total < 0.1) return "Kein nennenswerter Regen in den nächsten 24 Stunden";
    return `Regen ab ${hourNumber(firstWet)} Uhr, zusammen etwa ${formatMillimeters(Math.round(total * 10) / 10)}`;
  }

  const gusty = maxBy(hours, (hour) => hour.windGustsKmh);
  const gustText = gusty ? `, Böen bis ${Math.round(gusty.windGustsKmh ?? 0)} km/h gegen ${hourNumber(gusty)} Uhr` : "";
  return `Wind in km/h, der Pfeil zeigt wohin er weht${gustText}`;
}

/** Next 24 hours in one card: a temperature curve, rain bars or wind arrows, switchable with a segmented control. */
export function WeatherHourlyCard({ hours }: { hours: WeatherHour[] }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<Mode>("temp");
  const enter = useRef(new Animated.Value(1)).current;
  const draw = useRef(new Animated.Value(1)).current;

  const chart = useMemo(() => {
    const temps = hours.map((hour) => hour.temperatureC).filter((value): value is number => typeof value === "number");
    const min = temps.length ? Math.min(...temps) : 0;
    const max = temps.length ? Math.max(...temps) : 0;
    const yOf = (value: number | null) => 70 - (((value ?? min) - min) / Math.max(max - min, 1)) * 44;
    const points = hours.map((hour, index) => [COLUMN / 2 + index * COLUMN, yOf(hour.temperatureC)] as const);

    let line = "";
    let length = 0;
    points.forEach(([x, y], index) => {
      if (index === 0) {
        line = `M${x} ${y.toFixed(1)}`;
        return;
      }
      const [px, py] = points[index - 1];
      line += ` C${px + COLUMN / 2} ${py.toFixed(1)} ${x - COLUMN / 2} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`;
      length += Math.hypot(x - px, y - py);
    });

    const last = points[points.length - 1];
    const area = points.length ? `${line} L${last[0]} ${CHART} L${points[0][0]} ${CHART} Z` : "";

    return { area, firstY: points[0]?.[1] ?? 0, length: length * 1.1 + 1, line, yOf };
  }, [hours]);

  // Every mode switch fades the values in, rain bars grow and the temperature curve draws itself.
  useEffect(() => {
    if (reducedMotion) {
      enter.setValue(1);
      draw.setValue(1);
      return;
    }

    enter.setValue(0);
    Animated.timing(enter, { duration: 520, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }).start();

    if (mode === "temp") {
      draw.setValue(0);
      Animated.timing(draw, { duration: 900, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: false }).start();
    }
  }, [draw, enter, hours, mode, reducedMotion]);

  const dashOffset = draw.interpolate({ inputRange: [0, 1], outputRange: [chart.length, 0] });
  const labelOpacity = enter.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.6, 1] });
  const width = hours.length * COLUMN;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={[typography.section, { color: colors.text }]}>Stündlich</Text>
        <Text style={[styles.headerMeta, { color: colors.muted }]}>nächste 24 Stunden</Text>
      </View>

      <View style={[styles.segment, { backgroundColor: colors.input }]}>
        {modes.map((item) => {
          const active = item.id === mode;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={item.id}
              onPress={() => setMode(item.id)}
              style={[styles.segmentButton, active && [styles.segmentActive, { backgroundColor: colors.card }]]}
            >
              <Text style={[styles.segmentText, { color: active ? colors.text : colors.muted }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[typography.meta, { color: colors.textSoft }]}>{summaryFor(mode, hours)}</Text>

      <ScrollView contentContainerStyle={styles.scrollContent} horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
        <View style={{ width }}>
          {mode === "temp" ? (
            <View pointerEvents="none" style={[styles.chartLayer, { width }]}>
              <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]}>
                <Svg height={CHART} width={width}>
                  <Path d={chart.area} fill={colors.primary} fillOpacity={0.12} />
                </Svg>
              </Animated.View>
              <Svg height={CHART} width={width}>
                <AnimatedPath
                  d={chart.line}
                  fill="none"
                  stroke={colors.accentText}
                  strokeDasharray={[chart.length, chart.length]}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  strokeWidth={2.5}
                />
                <Circle cx={COLUMN / 2} cy={chart.firstY} fill={colors.card} r={4.5} stroke={colors.accentText} strokeWidth={2.5} />
              </Svg>
            </View>
          ) : null}

          <View style={styles.columns}>
            {hours.map((hour, index) => {
              const Icon = weatherIconForCode(hour.weatherCode, hour.isDay);
              const strong = index === 0 || new Date(hour.time).getHours() === 0;
              const chance = Math.round(hour.precipitationProbabilityPercent ?? 0);
              const barHeight = Math.max(Math.round(chance * 0.56), 3);
              const grow = enter.interpolate({
                extrapolate: "clamp",
                inputRange: [Math.min(index / hours.length, 0.6) * 0.5, Math.min(index / hours.length, 0.6) * 0.5 + 0.5],
                outputRange: [0, 1]
              });

              return (
                <View
                  key={hour.time}
                  style={[styles.column, index > 0 && new Date(hour.time).getHours() === 0 && [styles.daySeparator, { borderLeftColor: colors.border }]]}
                >
                  <Text numberOfLines={1} style={[styles.hourLabel, { color: strong ? colors.text : colors.muted, fontFamily: strong ? fonts.semibold : fonts.medium }]}>
                    {hourLabel(hour, index)}
                  </Text>
                  <View style={styles.hourIcon}>
                    <Icon color={colors.accentText} size={22} />
                  </View>
                  <View style={styles.chartCell}>
                    {mode === "temp" ? (
                      <Animated.Text style={[styles.value, { color: colors.text, opacity: labelOpacity, top: chart.yOf(hour.temperatureC) - 24 }]}>
                        {typeof hour.temperatureC === "number" ? `${Math.round(hour.temperatureC)}°` : "--"}
                      </Animated.Text>
                    ) : null}

                    {mode === "rain" ? (
                      <>
                        <Animated.Text
                          style={[
                            styles.smallValue,
                            { color: chance >= 30 ? colors.accentText : colors.muted, opacity: labelOpacity, top: CHART - BAR_BOTTOM - barHeight - 20 }
                          ]}
                        >
                          {chance} %
                        </Animated.Text>
                        <Animated.View
                          style={[
                            styles.bar,
                            {
                              backgroundColor: chance >= 30 ? colors.primary : colors.border,
                              height: barHeight,
                              transform: [{ scaleY: grow }]
                            }
                          ]}
                        />
                      </>
                    ) : null}

                    {mode === "wind" ? (
                      <Animated.View style={[styles.windCell, { opacity: labelOpacity }]}>
                        <Text style={[styles.value, styles.windValue, { color: colors.text }]}>
                          {typeof hour.windSpeedKmh === "number" ? Math.round(hour.windSpeedKmh) : "--"}
                        </Text>
                        <View style={[styles.windArrow, { backgroundColor: colors.input }]}>
                          <View style={{ transform: [{ rotate: `${(hour.windDirectionDegrees ?? 0) + 180}deg` }] }}>
                            <Navigation2 color={colors.textSoft} size={12} />
                          </View>
                        </View>
                      </Animated.View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    bottom: BAR_BOTTOM,
    left: (COLUMN - 20) / 2,
    position: "absolute",
    transformOrigin: "bottom",
    width: 20
  },
  card: {
    gap: spacing.md
  },
  chartCell: {
    height: CHART,
    width: COLUMN
  },
  chartLayer: {
    height: CHART,
    left: 0,
    position: "absolute",
    top: 52
  },
  column: {
    alignItems: "center",
    borderLeftColor: "transparent",
    borderLeftWidth: 1,
    width: COLUMN
  },
  columns: {
    flexDirection: "row"
  },
  daySeparator: {
    borderLeftWidth: 1
  },
  header: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  headerMeta: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  hourIcon: {
    alignItems: "center",
    height: 34,
    justifyContent: "center"
  },
  hourLabel: {
    fontSize: 12,
    height: 18
  },
  scroll: {
    marginHorizontal: -spacing.lg
  },
  scrollContent: {
    paddingHorizontal: spacing.lg
  },
  segment: {
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  segmentActive: {
    shadowColor: overlay.shadow,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  segmentButton: {
    alignItems: "center",
    borderRadius: 9,
    flex: 1,
    height: 36,
    justifyContent: "center"
  },
  segmentText: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  smallValue: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    left: 0,
    position: "absolute",
    right: 0,
    textAlign: "center"
  },
  value: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    left: 0,
    position: "absolute",
    right: 0,
    textAlign: "center"
  },
  windArrow: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 22,
    justifyContent: "center",
    left: (COLUMN - 22) / 2,
    position: "absolute",
    top: 42,
    width: 22
  },
  windCell: {
    ...StyleSheet.absoluteFillObject
  },
  windValue: {
    top: 14
  }
});
