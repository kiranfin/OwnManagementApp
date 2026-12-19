import { useEffect } from "react";
import { View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { duration, easing } from "../../theme/motion";
import { useTokens } from "../../theme/useTokens";
import { WeatherCurrent, WeatherDay } from "../../types";
import { formatTemperature, WeatherOutlook, weatherKindForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Moon, Sun, Umbrella } from "../ui/icons";
import { Text } from "../ui/Text";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";

const ENTER_MS = duration.slow * 1.25;
const ENTER_OFFSET = 10;

type WeatherHeroProps = {
  current: WeatherCurrent | null;
  /** Changes when the forecast of another place arrived, the card then slides in again. */
  locationId: string;
  outlook: WeatherOutlook | null;
  today: WeatherDay | null;
};

/** Current weather: big temperature, animated icon and the rain outlook for the next hours. */
export function WeatherHero({ current, locationId, outlook, today }: WeatherHeroProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  // Starts hidden, so the card is not drawn once and then hidden again for the first frame.
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  const OutlookIcon = outlook?.wet ? Umbrella : current?.isDay === false ? Moon : Sun;

  useEffect(() => {
    if (reducedMotion) {
      enter.value = 1;
      return;
    }
    enter.value = 0;
    enter.value = withTiming(1, { duration: ENTER_MS, easing: easing.standard });
  }, [enter, locationId, reducedMotion]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateY: interpolate(enter.value, [0, 1], [ENTER_OFFSET, 0]) }]
  }));

  return (
    <Card>
      <Animated.View style={enterStyle}>
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 gap-0.5">
            <Text tabular variant="numeral">
              {formatTemperature(current?.temperatureC)}
            </Text>
            <Text variant="h5">{current?.weatherLabel ?? "Unbekannt"}</Text>
            <Text tone="muted" variant="bodyS">
              Gefühlt {formatTemperature(current?.apparentTemperatureC)}, hoch {formatTemperature(today?.temperatureMaxC)}, tief {formatTemperature(today?.temperatureMinC)}
            </Text>
          </View>
          <AnimatedWeatherIcon kind={weatherKindForCode(current?.weatherCode, current?.isDay ?? true)} size={84} strokeWidth={1.4} />
        </View>
      </Animated.View>

      {outlook ? (
        <View className="flex-row items-center gap-2.5 rounded-sm bg-accent-soft px-3 py-2.5">
          <OutlookIcon color={tokens.accentText} size={20} />
          <View className="min-w-0 flex-1">
            <Text variant="labelS">{outlook.title}</Text>
            <Text tone="soft" variant="caption">
              {outlook.subtitle}
            </Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}
