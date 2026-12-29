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
import { formatWeatherTime } from "../../utils/weather";
import { useWeatherScreen } from "./useWeatherScreen";

/** Wetter: hero, hourly chart, seven days and detail tiles for the active location. */
export function WeatherScreen({ navigation }: { navigation?: { goBack(): void; navigate(route: string): void } }) {
  const { current, data, forecast, locations, reload, replayKey, savedLocation, setActiveLocation, settled, switching, tilesReady, today, tomorrow, view } = useWeatherScreen();

  if (forecast.isLoading && !data) {
    return <StateView title="Wetter wird geladen" type="loading" />;
  }

  if (forecast.isError && !data) {
    return <StateView actionLabel="Erneut versuchen" message={forecast.error.message} onAction={() => forecast.refetch()} title="Wetter konnte nicht geladen werden" type="error" />;
  }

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
              onPress={reload}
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
        <WeatherHero current={current} locationId={replayKey} outlook={view.outlook} today={today} />
        {view.hours.length ? <WeatherHourlyCard hours={view.hours} ready={settled} replayKey={replayKey} /> : null}
        {data?.daily.length ? <WeatherDayList currentTemperature={current?.temperatureC ?? null} days={data.daily.slice(0, 7)} ready={settled} replayKey={replayKey} /> : null}
        {tilesReady ? <WeatherDetailTiles current={current} hours={data?.hourly ?? []} now={view.now} today={today} tomorrow={tomorrow} /> : null}
        <Text className="mx-1" tone="muted" variant="caption">
          Daten von Open-Meteo{current ? `, aktualisiert ${formatWeatherTime(data?.generatedAt ?? current.time)}` : ""}
        </Text>
      </View>
    </Screen>
  );
}
