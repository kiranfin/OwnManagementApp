import { useEffect, useRef, useState } from "react";
import { Animated, Easing, LayoutAnimation, Pressable, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";
import { WeatherDay } from "../../types";
import { formatMillimeters, formatShortDate, formatWeatherTime, formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { ChevronDown } from "../ui/icons";
import { Text } from "../ui/Text";

type DayRowProps = {
  day: WeatherDay;
  /** Current temperature, only for today. Shown as a dot on the bar. */
  currentTemperature: number | null;
  grow: Animated.Value;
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
  const chevron = useRef(new Animated.Value(open ? 1 : 0)).current;
  const Icon = weatherIconForCode(day.weatherCode);
  const min = day.temperatureMinC ?? weekMin;
  const max = day.temperatureMaxC ?? weekMax;
  const span = Math.max(weekMax - weekMin, 1);
  const chance = Math.round(day.precipitationProbabilityMaxPercent ?? 0);
  const start = Math.min(index * 0.07, 0.42);
  const scale = grow.interpolate({ extrapolate: "clamp", inputRange: [start, start + 0.58], outputRange: [0, 1] });
  const dotOpacity = grow.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] });

  useEffect(() => {
    Animated.timing(chevron, { duration: reducedMotion ? 0 : 200, toValue: open ? 1 : 0, useNativeDriver: true }).start();
  }, [chevron, open, reducedMotion]);

  const rotate = chevron.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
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
            className="absolute inset-y-0 rounded-full bg-accent"
            style={{
              left: `${((min - weekMin) / span) * 100}%`,
              transform: [{ scaleX: scale }],
              transformOrigin: "left",
              width: `${Math.max(((max - min) / span) * 100, 4)}%`
            }}
          />
          {isToday && typeof currentTemperature === "number" ? (
            <Animated.View
              className="absolute -top-[3px] -ml-1.5 size-3 rounded-full border-[3px] border-ink bg-surface"
              style={{ left: `${Math.min(Math.max((currentTemperature - weekMin) / span, 0), 1) * 100}%`, opacity: dotOpacity }}
            />
          ) : null}
        </View>
        <Text className="w-[30px] text-right" tabular variant="h6">
          {Math.round(max)}°
        </Text>
        <Animated.View style={{ transform: [{ rotate }] }}>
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

/** Seven days with a temperature bar each, scaled to the whole week. Tapping a day shows its details. */
export function WeatherDayList({ currentTemperature, days }: { currentTemperature: number | null; days: WeatherDay[] }) {
  const reducedMotion = useReducedMotion();
  const [openDate, setOpenDate] = useState<string | null>(null);
  const grow = useRef(new Animated.Value(0)).current;
  const weekMin = Math.min(...days.map((day) => day.temperatureMinC ?? Infinity));
  const weekMax = Math.max(...days.map((day) => day.temperatureMaxC ?? -Infinity));
  const hasRange = Number.isFinite(weekMin) && Number.isFinite(weekMax);
  const firstDate = days[0]?.date;

  // Bars grow in one after another when the list appears or a new location loads.
  useEffect(() => {
    if (reducedMotion) {
      grow.setValue(1);
      return;
    }
    grow.setValue(0);
    Animated.timing(grow, { duration: 900, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }).start();
  }, [firstDate, grow, reducedMotion, weekMax, weekMin]);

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
