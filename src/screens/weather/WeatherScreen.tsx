import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { LocateFixed, Pencil, RefreshCw } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { IconButton } from "../../components/ui/IconButton";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { StateView } from "../../components/ui/StateView";
import { WeatherDayList } from "../../components/weather/WeatherDayList";
import { WeatherDetailTiles } from "../../components/weather/WeatherDetailTiles";
import { WeatherHero } from "../../components/weather/WeatherHero";
import { WeatherHourlyCard } from "../../components/weather/WeatherHourlyCard";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { useThemeColors } from "../../store/theme.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { spacing } from "../../theme/tokens";
import { formatWeatherTime, upcomingHours, weatherOutlook } from "../../utils/weather";

export function WeatherScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const savedLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
  const locations = useWeatherSettingsStore((state) => state.locations);
  const setActiveLocation = useWeatherSettingsStore((state) => state.setActiveLocation);
  const forecast = useWeatherForecast(72);
  const data = forecast.data;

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
    return <StateView message={forecast.error.message} title="Wetter konnte nicht geladen werden" type="error" />;
  }

  const current = data?.current ?? null;
  const today = data?.daily[0] ?? null;
  const tomorrow = data?.daily[1] ?? null;
  // While another location loads, the old forecast stays visible but dimmed.
  const switching = forecast.isPlaceholderData;

  return (
    <Screen>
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
        subtitle={current ? `${savedLocation.name} · Stand ${formatWeatherTime(current.time)}` : savedLocation.name}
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

      <View style={[styles.content, switching && styles.switching]}>
        <WeatherHero current={current} locationId={savedLocation.id} outlook={view.outlook} today={today} />
        {view.hours.length ? <WeatherHourlyCard hours={view.hours} /> : null}
        {data?.daily.length ? <WeatherDayList currentTemperature={current?.temperatureC ?? null} days={data.daily.slice(0, 7)} /> : null}
        <WeatherDetailTiles current={current} hours={data?.hourly ?? []} now={view.now} today={today} tomorrow={tomorrow} />
        <Text style={[styles.source, { color: colors.muted }]}>
          Daten von Open-Meteo{current ? ` · aktualisiert ${formatWeatherTime(data?.generatedAt ?? current.time)}` : ""}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg
  },
  source: {
    fontSize: 12,
    fontWeight: "500",
    marginHorizontal: spacing.xs
  },
  switching: {
    opacity: 0.55
  }
});
