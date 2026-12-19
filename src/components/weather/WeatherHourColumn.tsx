import { StyleSheet, View } from "react-native";
import Animated, { Easing, SharedValue, interpolate, useAnimatedStyle } from "react-native-reanimated";
import { useTokens } from "../../theme/useTokens";
import { WeatherHour } from "../../types";
import { formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Navigation2 } from "../ui/icons";
import { Text } from "../ui/Text";

export type HourlyMode = "temp" | "rain" | "wind";

export const HOUR_COLUMN = 48;
export const HOUR_CHART = 84;
const BAR_BOTTOM = 4;
/** Share of the entrance in which one rain bar grows; the bars start one after another before that. */
const BAR_SPAN = 0.5;
const BAR_START_MAX = 0.3;
// Applied per bar inside the worklet, so every bar eases on its own instead of sharing one front loaded curve.
const barEase = Easing.out(Easing.cubic);

function hourLabel(hour: WeatherHour, index: number) {
  if (index === 0) return "Jetzt";
  const date = new Date(hour.time);
  if (date.getHours() === 0) return formatWeekdayShort(date);
  return `${date.getHours()} Uhr`;
}

type HourColumnProps = {
  count: number;
  /** 0 to 1, the entrance of the values. Runs on the UI thread. */
  enter: SharedValue<number>;
  hour: WeatherHour;
  index: number;
  mode: HourlyMode;
  /** Top of the temperature label, so it sits right above the curve. */
  tempLabelTop: number;
};

/** One hour of the hourly card: time, icon and the value of the chosen mode (temperature label, rain bar or wind arrow). */
export function WeatherHourColumn({ count, enter, hour, index, mode, tempLabelTop }: HourColumnProps) {
  const tokens = useTokens();
  const Icon = weatherIconForCode(hour.weatherCode, hour.isDay);
  const midnight = new Date(hour.time).getHours() === 0;
  const strong = index === 0 || midnight;
  const chance = Math.round(hour.precipitationProbabilityPercent ?? 0);
  const barHeight = Math.max(Math.round(chance * 0.56), 3);
  const barStart = Math.min(index / count, 1) * BAR_START_MAX;

  const labelStyle = useAnimatedStyle(() => ({ opacity: interpolate(enter.value, [0, 0.4, 1], [0, 0.6, 1]) }));
  const barStyle = useAnimatedStyle(() => {
    const progress = Math.min(Math.max((enter.value - barStart) / BAR_SPAN, 0), 1);
    return { transform: [{ scaleY: barEase(progress) }] };
  });

  return (
    <View className={`items-center border-l ${index > 0 && midnight ? "border-line" : "border-transparent"}`} style={{ width: HOUR_COLUMN }}>
      <Text className="h-[18px]" numberOfLines={1} tabular tone={strong ? "ink" : "muted"} variant="caption">
        {hourLabel(hour, index)}
      </Text>
      <View className="h-[34px] items-center justify-center">
        <Icon color={tokens.accentText} size={22} />
      </View>
      <View style={{ height: HOUR_CHART, width: HOUR_COLUMN }}>
        {mode === "temp" ? (
          <Animated.View style={[styles.fullWidth, { top: tempLabelTop }, labelStyle]}>
            <Text className="text-center" tabular variant="labelS">
              {typeof hour.temperatureC === "number" ? `${Math.round(hour.temperatureC)}°` : "--"}
            </Text>
          </Animated.View>
        ) : null}

        {mode === "rain" ? (
          <>
            <Animated.View style={[styles.fullWidth, { top: HOUR_CHART - BAR_BOTTOM - barHeight - 20 }, labelStyle]}>
              <Text className="text-center" tabular tone={chance >= 30 ? "accent" : "muted"} variant="caption">
                {chance} %
              </Text>
            </Animated.View>
            <Animated.View style={[styles.bar, { backgroundColor: chance >= 30 ? tokens.accent : tokens.line, height: barHeight }, barStyle]} />
          </>
        ) : null}

        {mode === "wind" ? (
          <Animated.View style={[StyleSheet.absoluteFill, labelStyle]}>
            <View className="absolute inset-0">
              <Text className="absolute inset-x-0 top-3.5 text-center" tabular variant="labelS">
                {typeof hour.windSpeedKmh === "number" ? Math.round(hour.windSpeedKmh) : "--"}
              </Text>
              <View className="absolute top-[42px] size-[22px] items-center justify-center rounded-full bg-surface-sunken" style={{ left: (HOUR_COLUMN - 22) / 2 }}>
                <View style={{ transform: [{ rotate: `${(hour.windDirectionDegrees ?? 0) + 180}deg` }] }}>
                  <Navigation2 color={tokens.inkSoft} size={12} />
                </View>
              </View>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    bottom: BAR_BOTTOM,
    left: (HOUR_COLUMN - 20) / 2,
    position: "absolute",
    transformOrigin: "bottom",
    width: 20
  },
  fullWidth: {
    left: 0,
    position: "absolute",
    right: 0
  }
});
