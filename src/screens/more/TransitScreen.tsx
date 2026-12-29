import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { LocateFixed, MapPin, Plus, RefreshCw } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { LoadingLine } from "../../components/ui/LoadingLine";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { ConnectionCard } from "../../components/transit/ConnectionCard";
import { TransitSheets } from "../../components/transit/TransitSheets";
import { useTokens } from "../../theme/useTokens";
import { connectionLabel, formatTime } from "../../utils/transit";
import { locationHint, useTransitScreen } from "./useTransitScreen";

/** Bus und Bahn: the saved places as chips, every connection of the selected place as an expanded card, nearest departure first. */
export function TransitScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const tokens = useTokens();
  const screen = useTransitScreen();
  const { activePlace, connectionCount, coords, departures, openAddConnection, overview, places, refresh, resolved, selectedPlace, setDetailPlaceId, setPlaceOpen, setSelectedConnectionId, setSelectedPlaceId } = screen;

  if (!overview.data && (overview.isLoading || !resolved)) return <StateView title="Verbindungen werden geladen" type="loading" />;
  if (overview.isError && !overview.data) return <StateView actionLabel="Erneut versuchen" message={overview.error.message} onAction={() => overview.refetch()} title="Bus und Bahn konnte nicht geladen werden" type="error" />;

  return (
    <>
      <Screen onRefresh={() => overview.refetch()}>
        <ScreenHeader
          actions={
            <>
              <IconButton accessibilityLabel="Abfahrten aktualisieren" active={overview.isFetching} icon={RefreshCw} onPress={() => void refresh().then(() => overview.refetch())} tone="plain" />
              <IconButton accessibilityLabel="Verbindung hinzufügen" disabled={!selectedPlace} icon={Plus} onPress={openAddConnection} tone="plain" />
            </>
          }
          onBack={() => navigation?.goBack()}
          subtitle={`${places.length === 1 ? "1 Ort" : `${places.length} Orte`}, ${connectionLabel(connectionCount)}`}
          title="Bus und Bahn"
        />
        <StaleNotice query={overview} />

        <ChipRow>
          {places.map((place) => (
            <Chip active={place.id === selectedPlace?.id} key={place.id} label={`${place.icon?.trim() ? `${place.icon.trim()} ` : ""}${place.name}`} onPress={() => setSelectedPlaceId(place.id)} />
          ))}
          <Chip icon={Plus} label="Ort" onPress={() => setPlaceOpen(true)} />
        </ChipRow>

        {selectedPlace ? (
          <>
            <View className="flex-row items-center gap-1.5 px-1">
              <LocateFixed color={tokens.inkMuted} size={16} />
              {!activePlace && !resolved ? (
                <View className="flex-1">
                  <LoadingLine label={locationHint(activePlace, Boolean(coords), resolved)} tone="muted" variant="bodyS" />
                </View>
              ) : (
                <Text className="flex-1" numberOfLines={1} tone="muted" variant="bodyS">
                  {locationHint(activePlace, Boolean(coords), resolved)}
                </Text>
              )}
              {overview.dataUpdatedAt ? (
                <Text tabular tone="muted" variant="caption">
                  {`Live ${formatTime(new Date(overview.dataUpdatedAt).toISOString())}`}
                </Text>
              ) : null}
            </View>

            {departures.length ? (
              departures.map((connection, index) => (
                <ConnectionCard connection={connection} key={connection.id} label={index === 0 ? "Nächste Verbindung" : undefined} onPress={() => setSelectedConnectionId(connection.id)} walkMinutes={selectedPlace.walkMinutes} />
              ))
            ) : (
              <StateView actionLabel="Verbindung hinzufügen" icon={MapPin} message={`${selectedPlace.name} hat noch keine Verbindung.`} onAction={openAddConnection} title="Noch keine Verbindungen" />
            )}

            <Button onPress={() => setDetailPlaceId(selectedPlace.id)} size="sm" variant="ghost">
              {`${selectedPlace.name} verwalten`}
            </Button>
          </>
        ) : (
          <StateView actionLabel="Ort anlegen" icon={MapPin} message="Lege deinen ersten Standortbereich an, zum Beispiel Zuhause oder die Uni." onAction={() => setPlaceOpen(true)} title="Noch keine Orte" />
        )}
      </Screen>

      <TransitSheets screen={screen} />
    </>
  );
}
