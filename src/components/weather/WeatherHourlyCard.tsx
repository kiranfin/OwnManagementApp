import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";
import { useTokens } from "../../theme/useTokens";
import { WeatherHour } from "../../types";
import { formatMillimeters } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { HOUR_CHART, HOUR_COLUMN, HourlyMode, WeatherHourColumn } from "./WeatherHourColumn";

const modes: { label: string; value: HourlyMode }[] = [
  { label: "Temperatur", value: "temp" },
  { label: "Regen", value: "rain" },
  { label: "Wind", value: "wind" }
];

/** Values fade in and rain bars grow within this time. */
const ENTER_MS = duration.slow * 1.5;
/** The temperature curve draws itself a bit slower than the values appear. */
const DRAW_MS = duration.slow * 2.5;
/** Path length per pixel of width, roughly, so the draw covers about what is on screen. */
const CURVE_STRETCH = 1.1;
// An even draw across the screen. The standard curve starts so fast that the visible part was done after two frames and the
// curve seemed to pop in.
const drawEase = Easing.inOut(Easing.quad);

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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

function summaryFor(mode: HourlyMode, hours: WeatherHour[]) {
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

/** Curve and area paths of the temperatures, plus where each label sits. */
function buildChart(hours: WeatherHour[]) {
  const temps = hours.map((hour) => hour.temperatureC).filter((value): value is number => typeof value === "number");
  const min = temps.length ? Math.min(...temps) : 0;
  const max = temps.length ? Math.max(...temps) : 0;
  const yOf = (value: number | null) => 70 - (((value ?? min) - min) / Math.max(max - min, 1)) * 44;
  const points = hours.map((hour, index) => [HOUR_COLUMN / 2 + index * HOUR_COLUMN, yOf(hour.temperatureC)] as const);

  let line = "";
  let length = 0;
  points.forEach(([x, y], index) => {
    if (index === 0) {
      line = `M${x} ${y.toFixed(1)}`;
      return;
    }
    const [px, py] = points[index - 1];
    line += ` C${px + HOUR_COLUMN / 2} ${py.toFixed(1)} ${x - HOUR_COLUMN / 2} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`;
    length += Math.hypot(x - px, y - py);
  });

  const last = points[points.length - 1];
  const area = points.length ? `${line} L${last[0]} ${HOUR_CHART} L${points[0][0]} ${HOUR_CHART} Z` : "";

  return { area, firstY: points[0]?.[1] ?? 0, labelTops: hours.map((hour) => yOf(hour.temperatureC) - 24), length: length * 1.1 + 1, line };
}

type HourlyCardProps = {
  hours: WeatherHour[];
  /** False while the screen still slides in: the values wait, so the entrance is not played under the slide. */
  ready: boolean;
  /** Changes when the forecast of another place arrived. The entrance then plays again; a refresh of the same place does not. */
  replayKey: string;
};

/** Next 24 hours in one card: a temperature curve, rain bars or wind arrows, switchable with a segmented control. */
export function WeatherHourlyCard({ hours, ready, replayKey }: HourlyCardProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const { width: windowWidth } = useWindowDimensions();
  const [mode, setMode] = useState<HourlyMode>("temp");
  // Both start hidden, so nothing is drawn and then hidden again for the first frame.
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  const draw = useSharedValue(reducedMotion ? 1 : 0);
  const chart = useMemo(() => buildChart(hours), [hours]);

  // The entrance plays once the screen is in, again on every mode switch and when another place loaded. New data of the
  // same place (Heute's 24 hours swapped for the 72 of this screen, a refresh) keeps what is shown, so nothing flickers.
  useEffect(() => {
    if (reducedMotion) {
      enter.value = 1;
      draw.value = 1;
      return;
    }
    if (!ready) return;

    enter.value = 0;
    enter.value = withTiming(1, { duration: ENTER_MS, easing: easing.standard });
    if (mode === "temp") {
      draw.value = 0;
      draw.value = withTiming(1, { duration: DRAW_MS, easing: drawEase });
    }
  }, [draw, enter, mode, ready, reducedMotion, replayKey]);

  // Hides the old mode at once, before the new one renders: otherwise the curve stayed alone on the card until the rain bars
  // came, or the new values showed fully for a frame before growing in.
  const changeMode = (next: HourlyMode) => {
    if (next === mode) return;
    if (!reducedMotion) {
      enter.value = 0;
      draw.value = 0;
    }
    setMode(next);
  };

  const curveLength = chart.length;
  // Only the part on screen is drawn during the animation, the hours off to the right are added at its end.
  const revealLength = Math.min(windowWidth * CURVE_STRETCH, curveLength);
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: draw.value >= 1 ? 0 : curveLength - draw.value * revealLength }));
  const dotProps = useAnimatedProps(() => ({ opacity: enter.value }));
  const areaStyle = useAnimatedStyle(() => ({ opacity: enter.value }));
  const width = hours.length * HOUR_COLUMN;

  return (
    <Card>
      <View className="flex-row items-baseline justify-between">
        <Text variant="h5">Stündlich</Text>
        <Text tone="muted" variant="caption">
          nächste 24 Stunden
        </Text>
      </View>

      <Segmented onChange={changeMode} options={modes} value={mode} />

      <Text tone="soft" variant="bodyS">
        {summaryFor(mode, hours)}
      </Text>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}>
        <View style={{ width }}>
          {mode === "temp" ? (
            <View pointerEvents="none" style={[styles.chartLayer, { width }]}>
              <Animated.View style={[StyleSheet.absoluteFill, areaStyle]}>
                <Svg height={HOUR_CHART} width={width}>
                  <Path d={chart.area} fill={tokens.accent} fillOpacity={0.12} />
                </Svg>
              </Animated.View>
              <Svg height={HOUR_CHART} width={width}>
                <AnimatedPath
                  animatedProps={lineProps}
                  d={chart.line}
                  fill="none"
                  stroke={tokens.accent}
                  strokeDasharray={`${curveLength} ${curveLength}`}
                  strokeLinecap="round"
                  strokeWidth={2.5}
                />
                <AnimatedCircle animatedProps={dotProps} cx={HOUR_COLUMN / 2} cy={chart.firstY} fill={tokens.surface} r={4.5} stroke={tokens.accent} strokeWidth={2.5} />
              </Svg>
            </View>
          ) : null}

          <View className="flex-row">
            {hours.map((hour, index) => (
              <WeatherHourColumn count={hours.length} enter={enter} hour={hour} index={index} key={hour.time} mode={mode} tempLabelTop={chart.labelTops[index]} />
            ))}
          </View>
        </View>
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  chartLayer: {
    height: HOUR_CHART,
    left: 0,
    position: "absolute",
    top: 52
  }
});
