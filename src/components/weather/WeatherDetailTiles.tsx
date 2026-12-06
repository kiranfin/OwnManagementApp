import { ReactNode, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { WeatherCurrent, WeatherDay, WeatherHour } from "../../types";
import {
  formatDuration,
  formatMillimeters,
  formatPercent,
  formatWeatherTime,
  uvLevel,
  windDirectionName
} from "../../utils/weather";
import { CloudRain, Droplets, LucideIcon, Navigation2, Sun, Sunset, Wind } from "../ui/icons";
import { StatusPill, statusToneColors } from "../ui/StatusPill";
import { fonts } from "../../theme/fonts";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function Tile({ children, icon: Icon, label, wide }: { children: ReactNode; icon: LucideIcon; label: string; wide?: boolean }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.tile, wide && styles.wide, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.tileLabel}>
        <Icon color={colors.muted} size={14} />
        <Text style={[typography.overline, { color: colors.muted }]}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

/** Thin bar that fills up from the left when the tiles appear. */
function Meter({ color, grow, value }: { color: string; grow: Animated.Value; value: number }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.meter, { backgroundColor: colors.input }]}>
      <Animated.View
        style={[styles.meterFill, { backgroundColor: color, transform: [{ scaleX: grow }], width: `${Math.min(Math.max(value, 0.03), 1) * 100}%` }]}
      />
    </View>
  );
}

/** Compass arrow that swings to the wind direction and then keeps moving a little, like a vane. */
function WindVane({ degrees }: { degrees: number }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const settle = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const sway = useRef(new Animated.Value(0.5)).current;
  const target = degrees + 180;

  useEffect(() => {
    if (reducedMotion) {
      settle.setValue(1);
      sway.setValue(0.5);
      return;
    }

    settle.setValue(0);
    Animated.spring(settle, { friction: 5, tension: 30, toValue: 1, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { duration: 1400, easing: Easing.inOut(Easing.sin), toValue: 1, useNativeDriver: true }),
        Animated.timing(sway, { duration: 1400, easing: Easing.inOut(Easing.sin), toValue: 0, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [degrees, reducedMotion, settle, sway]);

  const rotate = Animated.add(
    settle.interpolate({ inputRange: [0, 1], outputRange: [0, target] }),
    sway.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] })
  ).interpolate({ inputRange: [-720, 720], outputRange: ["-720deg", "720deg"] });

  return (
    <View style={[styles.vane, { backgroundColor: colors.input, borderColor: colors.border }]}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Navigation2 color={colors.accentText} size={14} />
      </Animated.View>
    </View>
  );
}

const ARC = { bottom: 84, centerX: 150, radiusX: 130, radiusY: 70 };
const SAMPLES = 24;

function arcPoint(t: number) {
  const angle = Math.PI * t;
  return { x: ARC.centerX - ARC.radiusX * Math.cos(angle), y: ARC.bottom - ARC.radiusY * Math.sin(angle) };
}

/** Sun arc from sunrise to sunset. The sun moves to its current place when the tile appears. */
function SunTile({ now, today, tomorrow }: { now: Date; today: WeatherDay; tomorrow: WeatherDay | null }) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const sunrise = today.sunrise ? new Date(today.sunrise) : null;
  const sunset = today.sunset ? new Date(today.sunset) : null;
  const daylight = Boolean(sunrise && sunset && now >= sunrise && now <= sunset);
  const progress = sunrise && sunset ? Math.min(Math.max((now.getTime() - sunrise.getTime()) / (sunset.getTime() - sunrise.getTime()), 0), 1) : 0;
  const travel = useRef(new Animated.Value(0)).current;

  const samples = useMemo(() => {
    const points = Array.from({ length: SAMPLES + 1 }, (_, index) => arcPoint(index / SAMPLES));
    const lengths = points.map((point, index) => (index === 0 ? 0 : Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y)));
    const cumulative = lengths.map((_, index) => lengths.slice(0, index + 1).reduce((sum, value) => sum + value, 0));
    return { cumulative, inputRange: points.map((_, index) => index / SAMPLES), points, total: cumulative[cumulative.length - 1] };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      travel.setValue(progress);
      return;
    }
    travel.setValue(0);
    Animated.timing(travel, { duration: 1400, easing: Easing.out(Easing.cubic), toValue: progress, useNativeDriver: false }).start();
  }, [progress, reducedMotion, travel]);

  const cx = travel.interpolate({ inputRange: samples.inputRange, outputRange: samples.points.map((point) => point.x) });
  const cy = travel.interpolate({ inputRange: samples.inputRange, outputRange: samples.points.map((point) => point.y) });
  const dashOffset = travel.interpolate({ inputRange: samples.inputRange, outputRange: samples.cumulative.map((length) => samples.total - length) });
  const arc = `M20 ${ARC.bottom} A${ARC.radiusX} ${ARC.radiusY} 0 0 1 280 ${ARC.bottom}`;
  const sunColor = statusToneColors("warning", colors).fill;

  let caption = "Keine Sonnenzeiten";
  if (sunrise && sunset) {
    if (daylight) caption = `Noch ${formatDuration(sunset.getTime() - now.getTime())} hell`;
    else if (now < sunrise) caption = `Aufgang in ${formatDuration(sunrise.getTime() - now.getTime())}`;
    else caption = tomorrow?.sunrise ? `Morgen Aufgang ${formatWeatherTime(tomorrow.sunrise)}` : "Sonne ist untergegangen";
  }

  return (
    <Tile icon={Sunset} label="Sonne" wide>
      <Svg accessibilityLabel={caption} height={96} viewBox="0 0 300 96" width="100%">
        <Line stroke={colors.border} strokeWidth={1} x1={0} x2={300} y1={ARC.bottom} y2={ARC.bottom} />
        <Path d={arc} fill="none" stroke={colors.border} strokeDasharray={[4, 5]} strokeWidth={2} />
        <AnimatedPath
          d={arc}
          fill="none"
          stroke={sunColor}
          strokeDasharray={[samples.total, samples.total]}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          strokeWidth={3}
        />
        {daylight ? <AnimatedCircle cx={cx} cy={cy} fill={sunColor} r={8} stroke={colors.card} strokeWidth={3} /> : null}
      </Svg>
      <View style={styles.sunRow}>
        <View>
          <Text style={[styles.sunLabel, { color: colors.muted }]}>Aufgang</Text>
          <Text style={[styles.sunTime, { color: colors.text }]}>{today.sunrise ? formatWeatherTime(today.sunrise) : "--"}</Text>
        </View>
        <Text style={[typography.meta, styles.sunCaption, { color: colors.textSoft }]}>{caption}</Text>
        <View style={styles.sunEnd}>
          <Text style={[styles.sunLabel, { color: colors.muted }]}>Untergang</Text>
          <Text style={[styles.sunTime, { color: colors.text }]}>{today.sunset ? formatWeatherTime(today.sunset) : "--"}</Text>
        </View>
      </View>
    </Tile>
  );
}

type DetailTilesProps = {
  current: WeatherCurrent | null;
  /** Hourly values for the rest of today, used for the time of the UV peak. */
  hours: WeatherHour[];
  now: Date;
  today: WeatherDay | null;
  tomorrow: WeatherDay | null;
};

/** "Gerade jetzt": wind, UV, humidity, rain amount and the sun arc. */
export function WeatherDetailTiles({ current, hours, now, today, tomorrow }: DetailTilesProps) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const grow = useRef(new Animated.Value(0)).current;
  const uv = uvLevel(current?.uvIndex);
  const direction = windDirectionName(current?.windDirectionDegrees);
  const todayKey = now.toDateString();
  const uvPeak = hours
    .filter((hour) => new Date(hour.time).toDateString() === todayKey && typeof hour.uvIndex === "number")
    .reduce<WeatherHour | null>((best, hour) => (!best || (hour.uvIndex ?? 0) > (best.uvIndex ?? 0) ? hour : best), null);

  useEffect(() => {
    if (reducedMotion) {
      grow.setValue(1);
      return;
    }
    grow.setValue(0);
    Animated.timing(grow, { delay: 150, duration: 800, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }).start();
  }, [current?.time, grow, reducedMotion]);

  const windParts = [direction ? `aus ${direction}` : null, typeof current?.windGustsKmh === "number" ? `Böen ${Math.round(current.windGustsKmh)} km/h` : null];

  return (
    <View style={styles.section}>
      <Text style={[typography.overline, styles.sectionTitle, { color: colors.muted }]}>Gerade jetzt</Text>
      <View style={styles.grid}>
        <Tile icon={Wind} label="Wind">
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: colors.text }]}>
              {typeof current?.windSpeedKmh === "number" ? `${Math.round(current.windSpeedKmh)} km/h` : "--"}
            </Text>
            {typeof current?.windDirectionDegrees === "number" ? <WindVane degrees={current.windDirectionDegrees} /> : null}
          </View>
          <Text style={[styles.sub, { color: colors.muted }]}>{windParts.filter(Boolean).join(" · ") || "Keine Windwerte"}</Text>
        </Tile>

        <Tile icon={Sun} label="UV-Index">
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: colors.text }]}>{typeof current?.uvIndex === "number" ? Math.round(current.uvIndex) : "--"}</Text>
            <StatusPill label={uv.label} tone={uv.tone} />
          </View>
          <Meter color={statusToneColors(uv.tone, colors).fill} grow={grow} value={(current?.uvIndex ?? 0) / 11} />
          <Text style={[styles.sub, { color: colors.muted }]}>
            {typeof today?.uvIndexMax === "number"
              ? `Heute max. ${Math.round(today.uvIndexMax)}${uvPeak ? ` gegen ${new Date(uvPeak.time).getHours()} Uhr` : ""}`
              : "Kein Tageswert"}
          </Text>
        </Tile>

        <Tile icon={Droplets} label="Luftfeuchte">
          <Text style={[styles.value, { color: colors.text }]}>{formatPercent(current?.relativeHumidityPercent)}</Text>
          <Meter color={colors.primary} grow={grow} value={(current?.relativeHumidityPercent ?? 0) / 100} />
          <Text style={[styles.sub, { color: colors.muted }]}>Bewölkung {formatPercent(current?.cloudCoverPercent)}</Text>
        </Tile>

        <Tile icon={CloudRain} label="Regen">
          <Text style={[styles.value, { color: colors.text }]}>{formatMillimeters(today?.precipitationSumMm)}</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            heute erwartet{typeof today?.precipitationProbabilityMaxPercent === "number" ? `, Risiko bis ${Math.round(today.precipitationProbabilityMaxPercent)} %` : ""}
          </Text>
        </Tile>

        {today ? <SunTile now={now} today={today} tomorrow={tomorrow} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md
  },
  meter: {
    borderRadius: radius.full,
    height: 6,
    overflow: "hidden"
  },
  meterFill: {
    borderRadius: radius.full,
    height: 6,
    transformOrigin: "left"
  },
  section: {
    gap: spacing.sm
  },
  sectionTitle: {
    marginHorizontal: spacing.xs
  },
  sub: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  sunCaption: {
    flex: 1,
    textAlign: "center"
  },
  sunEnd: {
    alignItems: "flex-end"
  },
  sunLabel: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  sunRow: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  sunTime: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  tile: {
    borderRadius: radius.md,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: spacing.md
  },
  tileLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  value: {
    fontSize: 20,
    fontFamily: fonts.bold,
    lineHeight: 26
  },
  valueRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  vane: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  wide: {
    flexBasis: "100%"
  }
});
