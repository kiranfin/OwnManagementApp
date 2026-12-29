import { useState } from "react";
import { Pressable, View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { DesktopConnection } from "../../components/transit/desktop/DesktopConnection";
import { DesktopConnectionRow } from "../../components/transit/desktop/DesktopConnectionRow";
import { TransitSheets } from "../../components/transit/TransitSheets";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { LocateFixed, MapPin, Plus, RefreshCw } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useTokens } from "../../theme/useTokens";
import { connectionLabel, formatTime } from "../../utils/transit";
import { locationHint, useTransitScreen } from "./useTransitScreen";

const PAGE_WIDTH = 1200;
const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;
const LIST = { display: "flex", flex: "1 1 340px", flexDirection: "column", gap: 12, minWidth: 0 } as const;
const DETAIL = { flex: "1.25 1 380px", minWidth: 0 } as const;

/** Bus und Bahn in the Windows app: the connections of a place on the left, the picked journey beside them. */
export function TransitScreen() {
  const tokens = useTokens();
  const screen = useTransitScreen();
  const { activePlace, askRemoveConnection, connectionCount, coords, departures, openAddConnection, openEditConnection, overview, places, refresh, resolved, selectedPlace, setDetailPlaceId, setPlaceOpen, setSelectedPlaceId } = screen;
  const [pickedId, setPickedId] = useState<string | null>(null);

  if (!overview.data && (overview.isLoading || !resolved)) return <StateView title="Verbindungen werden geladen" type="loading" />;
  if (overview.isError && !overview.data) return <StateView actionLabel="Erneut versuchen" message={overview.error.message} onAction={() => overview.refetch()} title="Bus und Bahn konnte nicht geladen werden" type="error" />;

  const reload = () => refresh().then(() => overview.refetch());
  const picked = departures.find((connection) => connection.id === pickedId) ?? departures[0] ?? null;

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={reload}>
      <PageHeader
        actions={
          <>
            <IconButton accessibilityLabel="Abfahrten aktualisieren" active={overview.isFetching} icon={RefreshCw} onPress={() => void reload()} size={18} tone="plain" />
            {selectedPlace ? (
              <Button icon={Plus} onPress={openAddConnection} size="sm">
                Verbindung
              </Button>
            ) : null}
          </>
        }
        subtitle={[
          places.length === 1 ? "1 Ort" : `${places.length} Orte`,
          connectionLabel(connectionCount),
          overview.dataUpdatedAt ? `Stand ${formatTime(new Date(overview.dataUpdatedAt).toISOString())}` : null
        ]
          .filter(Boolean)
          .join(", ")}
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
          <View className="flex-row items-center gap-2">
            <LocateFixed color={tokens.inkMuted} size={16} />
            <Text tone="muted" variant="bodyS">
              {locationHint(activePlace, Boolean(coords), resolved)}
            </Text>
            <Pressable accessibilityRole="button" className="active:opacity-70" onPress={() => setDetailPlaceId(selectedPlace.id)}>
              <Text tone="accent" variant="labelS">
                {`${selectedPlace.name} verwalten`}
              </Text>
            </Pressable>
          </View>

          {picked ? (
            <div style={COLUMNS}>
              <div style={LIST}>
                {departures.map((connection) => (
                  <DesktopConnectionRow connection={connection} key={connection.id} onPress={() => setPickedId(connection.id)} selected={connection.id === picked.id} />
                ))}
              </div>
              <div style={DETAIL}>
                <DesktopConnection connection={picked} onDelete={askRemoveConnection} onEdit={openEditConnection} walkMinutes={selectedPlace.walkMinutes} />
              </div>
            </div>
          ) : (
            <StateView actionLabel="Verbindung hinzufügen" icon={MapPin} message={`${selectedPlace.name} hat noch keine Verbindung.`} onAction={openAddConnection} title="Noch keine Verbindungen" />
          )}
        </>
      ) : (
        <StateView actionLabel="Ort anlegen" icon={MapPin} message="Lege deinen ersten Standortbereich an, zum Beispiel Zuhause oder die Uni." onAction={() => setPlaceOpen(true)} title="Noch keine Orte" />
      )}

      <TransitSheets screen={screen} />
    </Screen>
  );
}
