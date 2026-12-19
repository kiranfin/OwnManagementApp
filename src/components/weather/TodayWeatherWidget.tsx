import { useMemo } from "react";
import { View } from "react-native";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { useTokens } from "../../theme/useTokens";
import { WeatherHour } from "../../types";
import { formatTemperature, upcomingHours, weatherIconForCode, weatherKindForCode, weatherOutlook } from "../../utils/weather";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { MapPin, Sun, Umbrella } from "../ui/icons";
import { LoadingLine } from "../ui/LoadingLine";
import { Text } from "../ui/Text";
import { AnimatedWeatherIcon } from "./AnimatedWeatherIcon";

const FORECAST_HOURS = 24;
const HOUR_STEP = 2;
const HOUR_COUNT = 6;
/** Below this chance an hour shows no rain line, so only the hours that matter stand out. */
const RAIN_CHANCE_SHOWN = 30;
const ICON_SIZE = 72;
const HOUR_ICON_SIZE = 18;
const TONE = "blue";

/** Every second hour from now on. The first entry is the current hour and reads "Jetzt". */
function stripHours(hours: WeatherHour[]) {
  return upcomingHours(hours)
    .filter((_, index) => index % HOUR_STEP === 0)
    .slice(0, HOUR_COUNT);
}

/** The next hours of today: time, icon, temperature and the rain chance when it is likely. */
function HourStrip({ hours }: { hours: WeatherHour[] }) {
  const tokens = useTokens();

  return (
    <View className="flex-row rounded-md bg-surface px-1 py-2.5">
      {hours.map((hour, index) => {
        const Icon = weatherIconForCode(hour.weatherCode, hour.isDay);
        const rain = hour.precipitationProbabilityPercent ?? 0;
        return (
          <View className="flex-1 items-center gap-1" key={hour.time}>
            <Text numberOfLines={1} tabular tone="muted" variant="caption">
              {index === 0 ? "Jetzt" : `${new Date(hour.time).getHours()} Uhr`}
            </Text>
            <Icon color={tokens.tagBlueText} size={HOUR_ICON_SIZE} />
            <Text tabular variant="h6">
              {formatTemperature(hour.temperatureC)}
            </Text>
            <Text className={rain >= RAIN_CHANCE_SHOWN ? todayWidgetText[TONE] : "opacity-0"} tabular variant="caption">
              {`${Math.round(rain)} %`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Weather on Heute, all about today: the temperature now with feels like, today's high and low, what the
 * next 12 hours bring in one sentence and a strip with the coming hours.
 */
export function TodayWeatherWidget({ onPress }: { onPress: () => void }) {
  const tokens = useTokens();
  const forecast = useWeatherForecast(FORECAST_HOURS);
  const location = useWeatherSettingsStore(selectActiveWeatherLocation);
  const current = forecast.data?.current ?? null;
  const today = forecast.data?.daily[0] ?? null;
  const hourly = forecast.data?.hourly;
  const hours = useMemo(() => stripHours(hourly ?? []), [hourly]);
  const outlook = useMemo(() => weatherOutlook(hourly ?? []), [hourly]);
  const temperature = formatTemperature(current?.temperatureC);
  const waiting = !current && !forecast.isError;
  const condition = current?.weatherLabel ?? (forecast.isError ? "Nicht verfügbar" : "Wird geladen");
  const details = [
    current?.apparentTemperatureC != null ? `Gefühlt ${formatTemperature(current.apparentTemperatureC)}` : null,
    today ? `Heute ${formatTemperature(today.temperatureMaxC)} / ${formatTemperature(today.temperatureMinC)}` : null
  ]
    .filter(Boolean)
    .join(", ");
  const OutlookIcon = outlook?.wet ? Umbrella : Sun;

  return (
    <TodayWidget accessibilityLabel={[`Wetter in ${location.name}: ${temperature}, ${condition}`, details, outlook?.title].filter(Boolean).join(". ")} onPress={onPress} tone={TONE}>
      <TodayWidgetHeader icon={MapPin} title={location.name} tone={TONE} />
      <View className="flex-row items-center gap-3">
        <View className="min-w-0 flex-1">
          <Text className={todayWidgetText[TONE]} tabular variant="numeral">
            {temperature}
          </Text>
          {waiting ? (
            <LoadingLine className={todayWidgetText[TONE]} label={condition} variant="h6" />
          ) : (
            <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="h6">
              {condition}
            </Text>
          )}
          {details ? (
            <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="bodyS">
              {details}
            </Text>
          ) : null}
        </View>
        <AnimatedWeatherIcon
          backgroundColor={tokens.tagBlue}
          color={tokens.tagBlueText}
          kind={weatherKindForCode(current?.weatherCode, current?.isDay ?? true)}
          size={ICON_SIZE}
          strokeWidth={1.3}
        />
      </View>
      {outlook ? (
        <View className="flex-row items-center gap-2">
          <OutlookIcon color={tokens.tagBlueText} size={16} />
          <Text className={`min-w-0 flex-1 ${todayWidgetText[TONE]}`} numberOfLines={2} variant="labelS">
            {outlook.title}
          </Text>
        </View>
      ) : null}
      {hours.length ? <HourStrip hours={hours} /> : null}
    </TodayWidget>
  );
}
