import { View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { LocateFixed, Pencil, RefreshCw } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { WeatherDayList } from "../../components/weather/WeatherDayList";
import { WeatherDetailTiles } from "../../components/weather/WeatherDetailTiles";
import { WeatherHero } from "../../components/weather/WeatherHero";
import { WeatherHourlyCard } from "../../components/weather/WeatherHourlyCard";
import { formatWeatherTime } from "../../utils/weather";
import { useWeatherScreen } from "./useWeatherScreen";

const PAGE_WIDTH = 1100;
const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;

/** Wetter in the Windows app: now and the next hours over the full width, the week beside the details of today. */
export function WeatherScreen({ navigation }: { navigation?: { navigate(route: string): void } }) {
  const { current, data, forecast, locations, reload, replayKey, savedLocation, setActiveLocation, settled, switching, tilesReady, today, tomorrow, view } = useWeatherScreen();

  if (forecast.isLoading && !data) return <StateView title="Wetter wird geladen" type="loading" />;
  if (forecast.isError && !data) {
    return <StateView actionLabel="Erneut versuchen" message={forecast.error.message} onAction={() => forecast.refetch()} title="Wetter konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => forecast.refetch()}>
      <PageHeader
        actions={
          <>
            {locations.length > 1 ? (
              <ChipRow>
                {locations.map((location) => (
                  <Chip active={location.id === savedLocation.id} icon={location.source === "current" ? LocateFixed : undefined} key={location.id} label={location.name} onPress={() => setActiveLocation(location.id)} />
                ))}
              </ChipRow>
            ) : null}
            <IconButton accessibilityLabel="Orte bearbeiten" icon={Pencil} onPress={() => navigation?.navigate("WeatherLocations")} size={17} tone="plain" />
            <IconButton accessibilityLabel="Wetter aktualisieren" active={forecast.isFetching} icon={RefreshCw} onPress={reload} size={17} tone="plain" />
          </>
        }
        subtitle={current ? `${savedLocation.name}, Stand ${formatWeatherTime(current.time)}` : savedLocation.name}
        title="Wetter"
      />

      <View className={`gap-4 ${switching ? "opacity-55" : ""}`}>
        <WeatherHero current={current} locationId={replayKey} outlook={view.outlook} today={today} />
        {view.hours.length ? <WeatherHourlyCard hours={view.hours} ready={settled} replayKey={replayKey} /> : null}
        <div style={COLUMNS}>
          {data?.daily.length ? (
            <div style={{ flex: "1.4 1 440px", minWidth: 0 }}>
              <WeatherDayList currentTemperature={current?.temperatureC ?? null} days={data.daily.slice(0, 7)} ready={settled} replayKey={replayKey} />
            </div>
          ) : null}
          <div style={{ flex: "1 1 320px", minWidth: 0 }}>
            {tilesReady ? <WeatherDetailTiles current={current} hours={data?.hourly ?? []} now={view.now} today={today} tomorrow={tomorrow} /> : null}
          </div>
        </div>
        <Text className="mx-1" tone="muted" variant="caption">
          Daten von Open-Meteo{current ? `, aktualisiert ${formatWeatherTime(data?.generatedAt ?? current.time)}` : ""}
        </Text>
      </View>
    </Screen>
  );
}
