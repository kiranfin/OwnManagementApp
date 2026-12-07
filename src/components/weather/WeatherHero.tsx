import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";
import { WeatherCurrent, WeatherDay } from "../../types";
import { formatTemperature, WeatherOutlook, weatherKindForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Moon, Sun, Umbrella } from "../ui/icons";
import { Text } from "../ui/Text";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";

const ENTER_MS = 450;
const ENTER_OFFSET = 10;

type WeatherHeroProps = {
  current: WeatherCurrent | null;
  /** Changes when the user picks another location, the card then slides in again. */
  locationId: string;
  outlook: WeatherOutlook | null;
  today: WeatherDay | null;
};

/** Current weather: big temperature, animated icon and the rain outlook for the next hours. */
export function WeatherHero({ current, locationId, outlook, today }: WeatherHeroProps) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const enter = useRef(new Animated.Value(1)).current;
  const OutlookIcon = outlook?.wet ? Umbrella : current?.isDay === false ? Moon : Sun;

  useEffect(() => {
    if (reducedMotion) return;
    enter.setValue(0);
    Animated.timing(enter, { duration: ENTER_MS, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }).start();
  }, [enter, locationId, reducedMotion]);

  const translateY = enter.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });

  return (
    <Card>
      <Animated.View style={{ opacity: enter, transform: [{ translateY }] }}>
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
