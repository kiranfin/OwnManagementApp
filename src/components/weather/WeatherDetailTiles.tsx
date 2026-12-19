import { ReactNode, useEffect, useMemo } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming
} from "react-native-reanimated";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { useLoopValue } from "../../hooks/useLoopValue";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useScreenFocused } from "../../hooks/useScreenFocused";
import { useTokens } from "../../theme/useTokens";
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
import { Text } from "../ui/Text";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function Tile({ children, icon: Icon, label, wide }: { children: ReactNode; icon: LucideIcon; label: string; wide?: boolean }) {
  const tokens = useTokens();

  return (
    <View className={`grow gap-1.5 rounded-md border border-line bg-surface px-3.5 py-3 ${wide ? "basis-full" : "basis-[47%]"}`}>
      <View className="flex-row items-center gap-1.5">
        <Icon color={tokens.inkMuted} size={14} />
        <Text className="uppercase" tone="muted" variant="caption">
          {label}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Thin bar that fills up from the left when the tiles appear. */
function Meter({ color, grow, value }: { color: string; grow: SharedValue<number>; value: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: grow.value }] }));

  return (
    <View className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
      <Animated.View
        style={[{ backgroundColor: color, borderRadius: 999, height: 6, transformOrigin: "left", width: `${Math.min(Math.max(value, 0.03), 1) * 100}%` }, style]}
      />
    </View>
  );
}

const SWAY_DEGREES = 6;
const SWAY_MS = 1400;

/** Compass arrow that swings to the wind direction and then keeps moving a little, like a vane. */
function WindVane({ degrees }: { degrees: number }) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const focused = useScreenFocused();
  const settle = useSharedValue(reducedMotion ? 1 : 0);
  // The sway only runs while the screen is visible, a hidden loop would keep the display drawing.
  const sway = useLoopValue(!reducedMotion && focused, SWAY_MS, { easing: Easing.inOut(Easing.sin), pingPong: true });
  const target = degrees + 180;

  useEffect(() => {
    if (reducedMotion) {
      settle.value = 1;
      return;
    }
    settle.value = 0;
    settle.value = withSpring(1, { damping: 7, stiffness: 30 });
  }, [degrees, reducedMotion, settle]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${settle.value * target + interpolate(sway.value, [0, 1], [-SWAY_DEGREES, SWAY_DEGREES])}deg` }]
  }));

  return (
    <View className="size-[34px] items-center justify-center rounded-full border border-line bg-surface-sunken">
      <Animated.View style={style}>
        <Navigation2 color={tokens.accentText} size={14} />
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
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const sunrise = today.sunrise ? new Date(today.sunrise) : null;
  const sunset = today.sunset ? new Date(today.sunset) : null;
  const daylight = Boolean(sunrise && sunset && now >= sunrise && now <= sunset);
  const progress = sunrise && sunset ? Math.min(Math.max((now.getTime() - sunrise.getTime()) / (sunset.getTime() - sunrise.getTime()), 0), 1) : 0;
  const travel = useSharedValue(0);

  const samples = useMemo(() => {
    const points = Array.from({ length: SAMPLES + 1 }, (_, index) => arcPoint(index / SAMPLES));
    const lengths = points.map((point, index) => (index === 0 ? 0 : Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y)));
    const cumulative = lengths.map((_, index) => lengths.slice(0, index + 1).reduce((sum, value) => sum + value, 0));
    return { cumulative, inputRange: points.map((_, index) => index / SAMPLES), points, total: cumulative[cumulative.length - 1] };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      travel.value = progress;
      return;
    }
    travel.value = 0;
    travel.value = withTiming(progress, { duration: 1400, easing: Easing.out(Easing.cubic) });
  }, [progress, reducedMotion, travel]);

  const pointX = samples.points.map((point) => point.x);
  const pointY = samples.points.map((point) => point.y);
  const dashes = samples.cumulative.map((length) => samples.total - length);
  const dashProps = useAnimatedProps(() => ({ strokeDashoffset: interpolate(travel.value, samples.inputRange, dashes) }));
  const sunProps = useAnimatedProps(() => ({ cx: interpolate(travel.value, samples.inputRange, pointX), cy: interpolate(travel.value, samples.inputRange, pointY) }));
  const arc = `M20 ${ARC.bottom} A${ARC.radiusX} ${ARC.radiusY} 0 0 1 280 ${ARC.bottom}`;
  const sunColor = statusToneColors("warning", tokens).fill;

  let caption = "Keine Sonnenzeiten";
  if (sunrise && sunset) {
    if (daylight) caption = `Noch ${formatDuration(sunset.getTime() - now.getTime())} hell`;
    else if (now < sunrise) caption = `Aufgang in ${formatDuration(sunrise.getTime() - now.getTime())}`;
    else caption = tomorrow?.sunrise ? `Morgen Aufgang ${formatWeatherTime(tomorrow.sunrise)}` : "Sonne ist untergegangen";
  }

  return (
    <Tile icon={Sunset} label="Sonne" wide>
      <Svg accessibilityLabel={caption} height={96} viewBox="0 0 300 96" width="100%">
        <Line stroke={tokens.line} strokeWidth={1} x1={0} x2={300} y1={ARC.bottom} y2={ARC.bottom} />
        <Path d={arc} fill="none" stroke={tokens.line} strokeDasharray={[4, 5]} strokeWidth={2} />
        <AnimatedPath
          d={arc}
          fill="none"
          stroke={sunColor}
          strokeDasharray={[samples.total, samples.total]}
          animatedProps={dashProps}
          strokeLinecap="round"
          strokeWidth={3}
        />
        {daylight ? <AnimatedCircle animatedProps={sunProps} fill={sunColor} r={8} stroke={tokens.surface} strokeWidth={3} /> : null}
      </Svg>
      <View className="flex-row items-end justify-between gap-2">
        <View>
          <Text tone="muted" variant="caption">
            Aufgang
          </Text>
          <Text tabular variant="h6">
            {today.sunrise ? formatWeatherTime(today.sunrise) : "--"}
          </Text>
        </View>
        <Text className="flex-1 text-center" tone="soft" variant="bodyS">
          {caption}
        </Text>
        <View className="items-end">
          <Text tone="muted" variant="caption">
            Untergang
          </Text>
          <Text tabular variant="h6">
            {today.sunset ? formatWeatherTime(today.sunset) : "--"}
          </Text>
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
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const grow = useSharedValue(0);
  const uv = uvLevel(current?.uvIndex);
  const direction = windDirectionName(current?.windDirectionDegrees);
  const todayKey = now.toDateString();
  const uvPeak = hours
    .filter((hour) => new Date(hour.time).toDateString() === todayKey && typeof hour.uvIndex === "number")
    .reduce<WeatherHour | null>((best, hour) => (!best || (hour.uvIndex ?? 0) > (best.uvIndex ?? 0) ? hour : best), null);

  useEffect(() => {
    if (reducedMotion) {
      grow.value = 1;
      return;
    }
    grow.value = 0;
    grow.value = withDelay(150, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [current?.time, grow, reducedMotion]);

  const windParts = [direction ? `aus ${direction}` : null, typeof current?.windGustsKmh === "number" ? `Böen ${Math.round(current.windGustsKmh)} km/h` : null];

  return (
    <View className="gap-2">
      <Text className="mx-1 uppercase" tone="muted" variant="caption">
        Gerade jetzt
      </Text>
      <View className="flex-row flex-wrap gap-3">
        <Tile icon={Wind} label="Wind">
          <View className="flex-row items-center justify-between gap-2">
            <Text tabular variant="h4">
              {typeof current?.windSpeedKmh === "number" ? `${Math.round(current.windSpeedKmh)} km/h` : "--"}
            </Text>
            {typeof current?.windDirectionDegrees === "number" ? <WindVane degrees={current.windDirectionDegrees} /> : null}
          </View>
          <Text tone="muted" variant="caption">
            {windParts.filter(Boolean).join(", ") || "Keine Windwerte"}
          </Text>
        </Tile>

        <Tile icon={Sun} label="UV-Index">
          <View className="flex-row items-center justify-between gap-2">
            <Text tabular variant="h4">
              {typeof current?.uvIndex === "number" ? Math.round(current.uvIndex) : "--"}
            </Text>
            <StatusPill label={uv.label} tone={uv.tone} />
          </View>
          <Meter color={statusToneColors(uv.tone, tokens).fill} grow={grow} value={(current?.uvIndex ?? 0) / 11} />
          <Text tone="muted" variant="caption">
            {typeof today?.uvIndexMax === "number"
              ? `Heute max. ${Math.round(today.uvIndexMax)}${uvPeak ? ` gegen ${new Date(uvPeak.time).getHours()} Uhr` : ""}`
              : "Kein Tageswert"}
          </Text>
        </Tile>

        <Tile icon={Droplets} label="Luftfeuchte">
          <Text tabular variant="h4">
            {formatPercent(current?.relativeHumidityPercent)}
          </Text>
          <Meter color={tokens.accent} grow={grow} value={(current?.relativeHumidityPercent ?? 0) / 100} />
          <Text tone="muted" variant="caption">
            Bewölkung {formatPercent(current?.cloudCoverPercent)}
          </Text>
        </Tile>

        <Tile icon={CloudRain} label="Regen">
          <Text tabular variant="h4">
            {formatMillimeters(today?.precipitationSumMm)}
          </Text>
          <Text tone="muted" variant="caption">
            heute erwartet{typeof today?.precipitationProbabilityMaxPercent === "number" ? `, Risiko bis ${Math.round(today.precipitationProbabilityMaxPercent)} %` : ""}
          </Text>
        </Tile>

        {today ? <SunTile now={now} today={today} tomorrow={tomorrow} /> : null}
      </View>
    </View>
  );
}
