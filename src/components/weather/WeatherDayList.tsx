import { useEffect, useState } from "react";
import { LayoutAnimation, Pressable, View } from "react-native";
import Animated, { Easing, SharedValue, interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";
import { useTokens } from "../../theme/useTokens";
import { WeatherDay } from "../../types";
import { formatMillimeters, formatShortDate, formatWeatherTime, formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { ChevronDown } from "../ui/icons";
import { Text } from "../ui/Text";

/** The whole cascade of bars, linear: every bar eases on its own slice of it. */
const GROW_MS = duration.slow * 2.5;
/** Share of the cascade one bar takes to grow. */
const BAR_SPAN = 0.58;
/** Offset between two rows as a share of the cascade, so the bars start one after another. */
const ROW_OFFSET = 0.07;
const barEase = Easing.out(Easing.cubic);

type DayRowProps = {
  day: WeatherDay;
  /** Current temperature, only for today. Shown as a dot on the bar. */
  currentTemperature: number | null;
  /** 0 to 1, linear, on the UI thread. */
  grow: SharedValue<number>;
  index: number;
  isToday: boolean;
  onToggle: () => void;
  open: boolean;
  weekMax: number;
  weekMin: number;
};

function DetailTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="w-[48.5%] gap-px rounded-sm bg-surface-sunken px-2.5 py-2">
      <Text tone="muted" variant="caption">
        {label}
      </Text>
      <Text variant="labelS">{value}</Text>
    </View>
  );
}

function DayRow({ currentTemperature, day, grow, index, isToday, onToggle, open, weekMax, weekMin }: DayRowProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const chevron = useSharedValue(open ? 1 : 0);
  const Icon = weatherIconForCode(day.weatherCode);
  const min = day.temperatureMinC ?? weekMin;
  const max = day.temperatureMaxC ?? weekMax;
  const span = Math.max(weekMax - weekMin, 1);
  const chance = Math.round(day.precipitationProbabilityMaxPercent ?? 0);
  const start = Math.min(index * ROW_OFFSET, 1 - BAR_SPAN);

  useEffect(() => {
    chevron.value = withTiming(open ? 1 : 0, { duration: reducedMotion ? 0 : duration.base, easing: easing.standard });
  }, [chevron, open, reducedMotion]);

  const barStyle = useAnimatedStyle(() => {
    const progress = Math.min(Math.max((grow.value - start) / BAR_SPAN, 0), 1);
    return { transform: [{ scaleX: barEase(progress) }] };
  });
  const dotStyle = useAnimatedStyle(() => ({ opacity: interpolate(grow.value, [0, 0.8, 1], [0, 0, 1]) }));
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${chevron.value * 180}deg` }] }));
  const sun = day.sunrise && day.sunset ? `${formatWeatherTime(day.sunrise)} bis ${formatWeatherTime(day.sunset)}` : "--";

  return (
    <View className={index > 0 ? "border-t border-line" : ""}>
      <Pressable
        accessibilityLabel={`${isToday ? "Heute" : formatWeekdayShort(day.date)}, ${day.weatherLabel}, ${Math.round(min)} bis ${Math.round(max)} Grad`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="min-h-[58px] flex-row items-center gap-2.5 active:opacity-70"
        onPress={onToggle}
      >
        <View className="w-[58px] gap-px">
          <Text variant="h6">{isToday ? "Heute" : formatWeekdayShort(day.date)}</Text>
          <Text tabular tone="muted" variant="caption">
            {formatShortDate(day.date)}
          </Text>
        </View>
        <View className="w-9 items-center gap-px">
          <Icon color={tokens.accentText} size={22} />
          {chance >= 20 ? (
            <Text tabular tone="accent" variant="caption">
              {chance} %
            </Text>
          ) : null}
        </View>
        <Text className="w-[30px] text-right" tabular tone="muted" variant="body">
          {Math.round(min)}°
        </Text>
        <View className="h-1.5 flex-1 rounded-full bg-surface-sunken">
          <Animated.View
            style={[
              {
                backgroundColor: tokens.accent,
                borderRadius: 999,
                bottom: 0,
                left: `${((min - weekMin) / span) * 100}%`,
                position: "absolute",
                top: 0,
                transformOrigin: "left",
                width: `${Math.max(((max - min) / span) * 100, 4)}%`
              },
              barStyle
            ]}
          />
          {isToday && typeof currentTemperature === "number" ? (
            <Animated.View
              style={[{ left: `${Math.min(Math.max((currentTemperature - weekMin) / span, 0), 1) * 100}%`, position: "absolute", top: -3 }, dotStyle]}
            >
              <View className="-ml-1.5 size-3 rounded-full border-[3px] border-ink bg-surface" />
            </Animated.View>
          ) : null}
        </View>
        <Text className="w-[30px] text-right" tabular variant="h6">
          {Math.round(max)}°
        </Text>
        <Animated.View style={chevronStyle}>
          <ChevronDown color={tokens.inkMuted} size={16} />
        </Animated.View>
      </Pressable>

      {open ? (
        <View className="gap-2 pb-3.5">
          <Text tone="soft" variant="bodyS">
            {day.weatherLabel}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <DetailTile label="Regen" value={`${formatMillimeters(day.precipitationSumMm)}, ${chance} %`} />
            <DetailTile label="Wind" value={typeof day.windSpeedMaxKmh === "number" ? `bis ${Math.round(day.windSpeedMaxKmh)} km/h` : "--"} />
            <DetailTile label="UV-Index" value={typeof day.uvIndexMax === "number" ? `max. ${Math.round(day.uvIndexMax)}` : "--"} />
            <DetailTile label="Sonne" value={sun} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

type DayListProps = {
  /** Current temperature, drawn as a dot on today's bar. */
  currentTemperature: number | null;
  days: WeatherDay[];
  /** False while the screen still slides in: the bars wait, so they do not grow under the slide. */
  ready: boolean;
  /** Changes when the forecast of another place arrived, the bars then grow again. A refresh of the same place does not. */
  replayKey: string;
};

/** Seven days with a temperature bar each, scaled to the whole week. Tapping a day shows its details. */
export function WeatherDayList({ currentTemperature, days, ready, replayKey }: DayListProps) {
  const reducedMotion = useReducedMotion();
  const [openDate, setOpenDate] = useState<string | null>(null);
  const grow = useSharedValue(reducedMotion ? 1 : 0);
  const weekMin = Math.min(...days.map((day) => day.temperatureMinC ?? Infinity));
  const weekMax = Math.max(...days.map((day) => day.temperatureMaxC ?? -Infinity));
  const hasRange = Number.isFinite(weekMin) && Number.isFinite(weekMax);

  // Bars grow in one after another once the screen is in and when another place loaded, on the UI thread.
  useEffect(() => {
    if (reducedMotion) {
      grow.value = 1;
      return;
    }
    if (!ready) return;
    grow.value = 0;
    grow.value = withTiming(1, { duration: GROW_MS, easing: easing.linear });
  }, [grow, ready, reducedMotion, replayKey]);

  const toggle = (date: string) => {
    if (!reducedMotion) LayoutAnimation.configureNext(LayoutAnimation.create(220, "easeInEaseOut", "opacity"));
    setOpenDate((current) => (current === date ? null : date));
  };

  return (
    <Card className="gap-0 pb-1.5">
      <View className="mb-1 flex-row items-baseline justify-between">
        <Text variant="h5">7 Tage</Text>
        {hasRange ? (
          <Text tabular tone="muted" variant="caption">
            {Math.round(weekMin)}° bis {Math.round(weekMax)}° diese Woche
          </Text>
        ) : null}
      </View>
      {days.map((day, index) => (
        <DayRow
          currentTemperature={currentTemperature}
          day={day}
          grow={grow}
          index={index}
          isToday={index === 0}
          key={day.date}
          onToggle={() => toggle(day.date)}
          open={openDate === day.date}
          weekMax={hasRange ? weekMax : 0}
          weekMin={hasRange ? weekMin : 0}
        />
      ))}
    </Card>
  );
}
