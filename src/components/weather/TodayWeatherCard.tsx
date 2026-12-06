import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useThemeColors } from "../../store/theme.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { typography } from "../../theme/tokens";
import { formatTemperature, weatherKindForCode, weatherOutlook } from "../../utils/weather";
import { Card } from "../ui/Card";
import { MapPin, Moon, Sun, Umbrella } from "../ui/icons";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";
import { fonts } from "../../theme/fonts";

/** Half width weather card on Heute. Shares a row with the transit card. */
export function TodayWeatherCard({ onPress }: { onPress: () => void }) {
  const colors = useThemeColors();
  const forecast = useWeatherForecast(24);
  const location = useWeatherSettingsStore(selectActiveWeatherLocation);
  const current = forecast.data?.current ?? null;
  const today = forecast.data?.daily[0] ?? null;
  const outlook = useMemo(() => weatherOutlook(forecast.data?.hourly ?? []), [forecast.data]);
  const OutlookIcon = outlook?.wet ? Umbrella : current?.isDay === false ? Moon : Sun;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.labelRow}>
        <MapPin color={colors.muted} size={13} />
        <Text numberOfLines={1} style={[styles.label, { color: colors.muted }]}>
          {location.name}
        </Text>
      </View>

      <View style={styles.main}>
        <Text style={[styles.temp, { color: colors.text }]}>{forecast.isLoading ? "--°" : formatTemperature(current?.temperatureC)}</Text>
        {current ? <AnimatedWeatherIcon kind={weatherKindForCode(current.weatherCode, current.isDay)} size={36} strokeWidth={1.6} /> : null}
      </View>

      <View style={styles.conditionRow}>
        <Text numberOfLines={1} style={[styles.condition, { color: colors.textSoft }]}>
          {current?.weatherLabel ?? (forecast.isError ? "Nicht verfügbar" : "Wird geladen")}
        </Text>
        {today ? (
          <Text style={[styles.range, { color: colors.muted }]}>
            <Text style={{ color: colors.warningText }}>↑ {formatTemperature(today.temperatureMaxC)}</Text> ↓ {formatTemperature(today.temperatureMinC)}
          </Text>
        ) : null}
      </View>

      {outlook ? (
        <View style={[styles.outlook, { backgroundColor: colors.accentSoft }]}>
          <OutlookIcon color={colors.accentText} size={14} />
          <Text numberOfLines={1} style={[styles.outlookText, { color: colors.accentText }]}>
            {outlook.short}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 6,
    minHeight: 148,
    padding: 14
  },
  condition: {
    ...typography.meta,
    flexShrink: 1
  },
  conditionRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 6,
    justifyContent: "space-between"
  },
  label: {
    flexShrink: 1,
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minHeight: 16
  },
  main: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between"
  },
  outlook: {
    alignItems: "center",
    borderRadius: 10,
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  outlookText: {
    flexShrink: 1,
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  range: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  temp: {
    fontSize: 36,
    fontFamily: fonts.bold,
    letterSpacing: -1,
    lineHeight: 40
  }
});
