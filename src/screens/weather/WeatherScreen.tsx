import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { LocateFixed, Pencil, RefreshCw } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { Text } from "../../components/ui/Text";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { IconButton } from "../../components/ui/IconButton";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { StateView } from "../../components/ui/StateView";
import { WeatherDayList } from "../../components/weather/WeatherDayList";
import { WeatherDetailTiles } from "../../components/weather/WeatherDetailTiles";
import { WeatherHero } from "../../components/weather/WeatherHero";
import { WeatherHourlyCard } from "../../components/weather/WeatherHourlyCard";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { formatWeatherTime, upcomingHours, weatherOutlook } from "../../utils/weather";

/** Wetter: hero, hourly chart, seven days and detail tiles for the active location. */
export function WeatherScreen({ navigation }: { navigation?: { goBack(): void; navigate(route: string): void } }) {
  const queryClient = useQueryClient();
  const savedLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
  const locations = useWeatherSettingsStore((state) => state.locations);
  const setActiveLocation = useWeatherSettingsStore((state) => state.setActiveLocation);
  const forecast = useWeatherForecast(72);
  const data = forecast.data;
  // The week and the detail tiles sit below the fold and are heavy (charts, many rows): they mount after the screen slid in,
  // so it opens at once instead of after a long first render.
  const settled = useAfterTransition();

  // Recomputed only when new data arrives, so the chart animations do not restart on every render.
  const view = useMemo(() => {
    const now = new Date();
    const hourly = data?.hourly ?? [];
    return {
      hours: upcomingHours(hourly, now).slice(0, 24),
      now,
      outlook: weatherOutlook(hourly, now)
    };
  }, [data]);

  if (forecast.isLoading && !data) {
    return <StateView title="Wetter wird geladen" type="loading" />;
  }

  if (forecast.isError && !data) {
    return <StateView actionLabel="Erneut versuchen" message={forecast.error.message} onAction={() => forecast.refetch()} title="Wetter konnte nicht geladen werden" type="error" />;
  }

  const current = data?.current ?? null;
  const today = data?.daily[0] ?? null;
  const tomorrow = data?.daily[1] ?? null;
  // While another location loads, the old forecast stays visible but dimmed.
  const switching = forecast.isPlaceholderData;

  return (
    <Screen onRefresh={() => forecast.refetch()}>
      <ScreenHeader
        actions={
          <>
            <IconButton accessibilityLabel="Orte bearbeiten" icon={Pencil} onPress={() => navigation?.navigate("WeatherLocations")} size={17} />
            <IconButton
              accessibilityLabel="Wetter aktualisieren"
              active={forecast.isFetching}
              icon={RefreshCw}
              onPress={() => {
                queryClient.invalidateQueries({ queryKey: ["weather"] });
              }}
              size={17}
            />
          </>
        }
        onBack={() => navigation?.goBack()}
        subtitle={current ? `${savedLocation.name}, Stand ${formatWeatherTime(current.time)}` : savedLocation.name}
        title="Wetter"
      />

      {locations.length > 1 ? (
        <ChipRow>
          {locations.map((location) => (
            <Chip
              active={location.id === savedLocation.id}
              icon={location.source === "current" ? LocateFixed : undefined}
              key={location.id}
              label={location.name}
              onPress={() => setActiveLocation(location.id)}
            />
          ))}
        </ChipRow>
      ) : null}

      <View className={`gap-4 ${switching ? "opacity-55" : ""}`}>
        <WeatherHero current={current} locationId={savedLocation.id} outlook={view.outlook} today={today} />
        {view.hours.length ? <WeatherHourlyCard hours={view.hours} /> : null}
        {settled && data?.daily.length ? <WeatherDayList currentTemperature={current?.temperatureC ?? null} days={data.daily.slice(0, 7)} /> : null}
        {settled ? <WeatherDetailTiles current={current} hours={data?.hourly ?? []} now={view.now} today={today} tomorrow={tomorrow} /> : null}
        <Text className="mx-1" tone="muted" variant="caption">
          Daten von Open-Meteo{current ? `, aktualisiert ${formatWeatherTime(data?.generatedAt ?? current.time)}` : ""}
        </Text>
      </View>
    </Screen>
  );
}
