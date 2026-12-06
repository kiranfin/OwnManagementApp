import { useEffect, useRef, useState } from "react";
import { Animated, Easing, LayoutAnimation, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { radius, spacing, typography } from "../../theme/tokens";
import { WeatherDay } from "../../types";
import { formatMillimeters, formatShortDate, formatWeatherTime, formatWeekdayShort, weatherIconForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { ChevronDown } from "../ui/icons";
import { fonts } from "../../theme/fonts";

type DayRowProps = {
  colors: AppColors;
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

function DetailTile({ colors, label, value }: { colors: AppColors; label: string; value: string }) {
  return (
    <View style={[styles.detailTile, { backgroundColor: colors.input }]}>
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function DayRow({ colors, currentTemperature, day, grow, index, isToday, onToggle, open, weekMax, weekMin }: DayRowProps) {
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
    <View style={index > 0 && [styles.rowBorder, { borderTopColor: colors.border }]}>
      <Pressable
        accessibilityLabel={`${isToday ? "Heute" : formatWeekdayShort(day.date)}, ${day.weatherLabel}, ${Math.round(min)} bis ${Math.round(max)} Grad`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.name}>
          <Text style={[styles.dayName, { color: colors.text }]}>{isToday ? "Heute" : formatWeekdayShort(day.date)}</Text>
          <Text style={[styles.dayDate, { color: colors.muted }]}>{formatShortDate(day.date)}</Text>
        </View>
        <View style={styles.icon}>
          <Icon color={colors.accentText} size={22} />
          {chance >= 20 ? <Text style={[styles.chance, { color: colors.accentText }]}>{chance} %</Text> : null}
        </View>
        <Text style={[styles.min, { color: colors.muted }]}>{Math.round(min)}°</Text>
        <View style={[styles.track, { backgroundColor: colors.input }]}>
          <Animated.View
            style={[
              styles.range,
              {
                backgroundColor: colors.primary,
                left: `${((min - weekMin) / span) * 100}%`,
                transform: [{ scaleX: scale }],
                width: `${Math.max(((max - min) / span) * 100, 4)}%`
              }
            ]}
          />
          {isToday && typeof currentTemperature === "number" ? (
            <Animated.View
              style={[
                styles.nowDot,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.text,
                  left: `${Math.min(Math.max((currentTemperature - weekMin) / span, 0), 1) * 100}%`,
                  opacity: dotOpacity
                }
              ]}
            />
          ) : null}
        </View>
        <Text style={[styles.max, { color: colors.text }]}>{Math.round(max)}°</Text>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <ChevronDown color={colors.muted} size={16} />
        </Animated.View>
      </Pressable>

      {open ? (
        <View style={styles.details}>
          <Text style={[typography.meta, { color: colors.textSoft }]}>{day.weatherLabel}</Text>
          <View style={styles.detailGrid}>
            <DetailTile colors={colors} label="Regen" value={`${formatMillimeters(day.precipitationSumMm)} · ${chance} %`} />
            <DetailTile colors={colors} label="Wind" value={typeof day.windSpeedMaxKmh === "number" ? `bis ${Math.round(day.windSpeedMaxKmh)} km/h` : "--"} />
            <DetailTile colors={colors} label="UV-Index" value={typeof day.uvIndexMax === "number" ? `max. ${Math.round(day.uvIndexMax)}` : "--"} />
            <DetailTile colors={colors} label="Sonne" value={sun} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Seven days with a temperature bar each, scaled to the whole week. Tapping a day shows its details. */
export function WeatherDayList({ currentTemperature, days }: { currentTemperature: number | null; days: WeatherDay[] }) {
  const colors = useThemeColors();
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
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={[typography.section, { color: colors.text }]}>7 Tage</Text>
        {hasRange ? (
          <Text style={[styles.headerMeta, { color: colors.muted }]}>
            {Math.round(weekMin)}° bis {Math.round(weekMax)}° diese Woche
          </Text>
        ) : null}
      </View>
      {days.map((day, index) => (
        <DayRow
          colors={colors}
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

const styles = StyleSheet.create({
  card: {
    gap: 0,
    paddingBottom: 6
  },
  chance: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  dayDate: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  dayName: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  detailTile: {
    borderRadius: radius.sm,
    gap: 1,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
    width: "48.5%"
  },
  detailValue: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  details: {
    gap: spacing.sm,
    paddingBottom: 14
  },
  header: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.xs
  },
  headerMeta: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  icon: {
    alignItems: "center",
    gap: 1,
    width: 36
  },
  max: {
    fontSize: 15,
    fontFamily: fonts.semibold,
    textAlign: "right",
    width: 30
  },
  min: {
    fontSize: 15,
    fontFamily: fonts.medium,
    textAlign: "right",
    width: 30
  },
  name: {
    gap: 1,
    width: 58
  },
  nowDot: {
    borderRadius: radius.full,
    borderWidth: 3,
    height: 12,
    marginLeft: -6,
    position: "absolute",
    top: -3,
    width: 12
  },
  pressed: {
    opacity: 0.7
  },
  range: {
    borderRadius: radius.full,
    bottom: 0,
    position: "absolute",
    top: 0,
    transformOrigin: "left"
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 58
  },
  rowBorder: {
    borderTopWidth: 1
  },
  track: {
    borderRadius: radius.full,
    flex: 1,
    height: 6
  }
});
