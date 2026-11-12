import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { WeatherCurrent, WeatherDay } from "../../types";
import { formatTemperature, WeatherOutlook, weatherKindForCode } from "../../utils/weather";
import { Card } from "../ui/Card";
import { Moon, Sun, Umbrella } from "../ui/icons";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";

type WeatherHeroProps = {
  current: WeatherCurrent | null;
  /** Changes when the user picks another location, the card then slides in again. */
  locationId: string;
  outlook: WeatherOutlook | null;
  today: WeatherDay | null;
};

/** Current weather: big temperature, animated icon and the rain outlook for the next hours. */
export function WeatherHero({ current, locationId, outlook, today }: WeatherHeroProps) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const enter = useRef(new Animated.Value(1)).current;
  const OutlookIcon = outlook?.wet ? Umbrella : current?.isDay === false ? Moon : Sun;

  useEffect(() => {
    if (reducedMotion) return;
    enter.setValue(0);
    Animated.timing(enter, { duration: 450, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }).start();
  }, [enter, locationId, reducedMotion]);

  const translateY = enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  return (
    <Card style={styles.card}>
      <Animated.View style={[styles.main, { opacity: enter, transform: [{ translateY }] }]}>
        <View style={styles.text}>
          <Text style={[styles.temp, { color: colors.text }]}>{formatTemperature(current?.temperatureC)}</Text>
          <Text style={[typography.section, { color: colors.text }]}>{current?.weatherLabel ?? "Unbekannt"}</Text>
          <Text style={[typography.meta, { color: colors.muted }]}>
            Gefühlt {formatTemperature(current?.apparentTemperatureC)} ·{" "}
            <Text style={[styles.range, { color: colors.warningText }]}>↑ {formatTemperature(today?.temperatureMaxC)}</Text>{" "}
            <Text style={styles.range}>↓ {formatTemperature(today?.temperatureMinC)}</Text>
          </Text>
        </View>
        <AnimatedWeatherIcon kind={weatherKindForCode(current?.weatherCode, current?.isDay ?? true)} size={84} strokeWidth={1.4} />
      </Animated.View>

      {outlook ? (
        <View style={[styles.outlook, { backgroundColor: colors.accentSoft }]}>
          <OutlookIcon color={colors.accentText} size={20} />
          <View style={styles.text}>
            <Text style={[styles.outlookTitle, { color: colors.text }]}>{outlook.title}</Text>
            <Text style={[styles.outlookSub, { color: colors.textSoft }]}>{outlook.subtitle}</Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14
  },
  main: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between"
  },
  outlook: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10
  },
  outlookSub: {
    fontSize: 12,
    fontWeight: "500"
  },
  outlookTitle: {
    fontSize: 14,
    fontWeight: "600"
  },
  range: {
    fontWeight: "600"
  },
  temp: {
    fontSize: 64,
    fontWeight: "700",
    letterSpacing: -2,
    lineHeight: 70
  },
  text: {
    flex: 1,
    gap: 2,
    minWidth: 0
  }
});
