import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";
import { WeatherHour } from "../../types";
import { formatMillimeters, formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Navigation2 } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";

type Mode = "temp" | "rain" | "wind";

const modes: { label: string; value: Mode }[] = [
  { label: "Temperatur", value: "temp" },
  { label: "Regen", value: "rain" },
  { label: "Wind", value: "wind" }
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
  const tokens = useTokens();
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
    <Card>
      <View className="flex-row items-baseline justify-between">
        <Text variant="h5">Stündlich</Text>
        <Text tone="muted" variant="caption">
          nächste 24 Stunden
        </Text>
      </View>

      <Segmented onChange={setMode} options={modes} value={mode} />

      <Text tone="soft" variant="bodyS">
        {summaryFor(mode, hours)}
      </Text>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}>
        <View style={{ width }}>
          {mode === "temp" ? (
            <View pointerEvents="none" style={[styles.chartLayer, { width }]}>
              <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]}>
                <Svg height={CHART} width={width}>
                  <Path d={chart.area} fill={tokens.accent} fillOpacity={0.12} />
                </Svg>
              </Animated.View>
              <Svg height={CHART} width={width}>
                <AnimatedPath
                  d={chart.line}
                  fill="none"
                  stroke={tokens.accent}
                  strokeDasharray={[chart.length, chart.length]}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  strokeWidth={2.5}
                />
                <Circle cx={COLUMN / 2} cy={chart.firstY} fill={tokens.surface} r={4.5} stroke={tokens.accent} strokeWidth={2.5} />
              </Svg>
            </View>
          ) : null}

          <View className="flex-row">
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
                  className={`items-center border-l ${index > 0 && new Date(hour.time).getHours() === 0 ? "border-line" : "border-transparent"}`}
                  key={hour.time}
                  style={{ width: COLUMN }}
                >
                  <Text className="h-[18px]" numberOfLines={1} tabular tone={strong ? "ink" : "muted"} variant="caption">
                    {hourLabel(hour, index)}
                  </Text>
                  <View className="h-[34px] items-center justify-center">
                    <Icon color={tokens.accentText} size={22} />
                  </View>
                  <View style={{ height: CHART, width: COLUMN }}>
                    {mode === "temp" ? (
                      <Animated.View className="absolute inset-x-0" style={{ opacity: labelOpacity, top: chart.yOf(hour.temperatureC) - 24 }}>
                        <Text className="text-center" tabular variant="labelS">
                          {typeof hour.temperatureC === "number" ? `${Math.round(hour.temperatureC)}°` : "--"}
                        </Text>
                      </Animated.View>
                    ) : null}

                    {mode === "rain" ? (
                      <>
                        <Animated.View className="absolute inset-x-0" style={{ opacity: labelOpacity, top: CHART - BAR_BOTTOM - barHeight - 20 }}>
                          <Text className="text-center" tabular tone={chance >= 30 ? "accent" : "muted"} variant="caption">
                            {chance} %
                          </Text>
                        </Animated.View>
                        <Animated.View
                          style={[
                            styles.bar,
                            { backgroundColor: chance >= 30 ? tokens.accent : tokens.line, height: barHeight, transform: [{ scaleY: grow }] }
                          ]}
                        />
                      </>
                    ) : null}

                    {mode === "wind" ? (
                      <Animated.View className="absolute inset-0" style={{ opacity: labelOpacity }}>
                        <Text className="absolute inset-x-0 top-3.5 text-center" tabular variant="labelS">
                          {typeof hour.windSpeedKmh === "number" ? Math.round(hour.windSpeedKmh) : "--"}
                        </Text>
                        <View className="absolute top-[42px] size-[22px] items-center justify-center rounded-full bg-surface-sunken" style={{ left: (COLUMN - 22) / 2 }}>
                          <View style={{ transform: [{ rotate: `${(hour.windDirectionDegrees ?? 0) + 180}deg` }] }}>
                            <Navigation2 color={tokens.inkSoft} size={12} />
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
  chartLayer: {
    height: CHART,
    left: 0,
    position: "absolute",
    top: 52
  }
});
