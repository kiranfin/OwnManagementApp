import { useMemo } from "react";
import { View } from "react-native";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { useTokens } from "../../theme/useTokens";
import { formatTemperature, weatherKindForCode, weatherOutlook } from "../../utils/weather";
import { Card } from "../ui/Card";
import { MapPin, Moon, Sun, Umbrella } from "../ui/icons";
import { Text } from "../ui/Text";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";

/** Weather card on Heute: place, temperature, condition with high and low, and the rain outlook. */
export function TodayWeatherCard({ onPress }: { onPress: () => void }) {
  const tokens = useTokens();
  const forecast = useWeatherForecast(24);
  const location = useWeatherSettingsStore(selectActiveWeatherLocation);
  const current = forecast.data?.current ?? null;
  const today = forecast.data?.daily[0] ?? null;
  const outlook = useMemo(() => weatherOutlook(forecast.data?.hourly ?? []), [forecast.data]);
  const OutlookIcon = outlook?.wet ? Umbrella : current?.isDay === false ? Moon : Sun;

  return (
    <Card className="gap-2" onPress={onPress}>
      <View className="min-h-4 flex-row items-center gap-1.5">
        <MapPin color={tokens.inkMuted} size={13} />
        <Text className="shrink" numberOfLines={1} tone="muted" variant="caption">
          {location.name}
        </Text>
      </View>

      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text tabular variant="h1">
            {forecast.isLoading ? "--°" : formatTemperature(current?.temperatureC)}
          </Text>
          <Text numberOfLines={1} tone="soft" variant="body">
            {current?.weatherLabel ?? (forecast.isError ? "Nicht verfügbar" : "Wird geladen")}
          </Text>
          {today ? (
            <Text tabular tone="muted" variant="bodyS">
              Hoch {formatTemperature(today.temperatureMaxC)}, tief {formatTemperature(today.temperatureMinC)}
            </Text>
          ) : null}
        </View>
        {current ? <AnimatedWeatherIcon kind={weatherKindForCode(current.weatherCode, current.isDay)} size={56} strokeWidth={1.5} /> : null}
      </View>

      {outlook ? (
        <View className="flex-row items-center gap-2 rounded-sm bg-accent-soft px-3 py-2">
          <OutlookIcon color={tokens.accentText} size={16} />
          <Text className="shrink" numberOfLines={1} tone="accent" variant="labelS">
            {outlook.short}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
