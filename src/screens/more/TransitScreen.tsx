import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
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
import { ConnectionFormSheet } from "../../components/transit/ConnectionFormSheet";
import { ConnectionCard } from "../../components/transit/ConnectionCard";
import { PlaceFormSheet } from "../../components/transit/PlaceFormSheet";
import { ConnectionDetailSheet, PlaceDetailSheet } from "../../components/transit/TransitDetailSheets";
import {
  ConnectionForm,
  formFromConnection,
  formFromPlace,
  initialConnectionForm,
  initialPlaceForm,
  PlaceForm
} from "../../components/transit/transitForms";
import { useStopSearch, useTransitActions, useTransitLocation, useTransitOverview } from "../../hooks/useTransit";
import { useTokens } from "../../theme/useTokens";
import { TransitActiveConnection, TransitOverviewPlace } from "../../types";
import { connectionLabel, formatDistance, formatTime, sortByDeparture } from "../../utils/transit";

function locationHint(active: TransitOverviewPlace | null, hasCoords: boolean, resolved: boolean) {
  if (active) return `Du bist in ${active.name}, Radius ${formatDistance(active.radiusKm)}`;
  if (!resolved) return "Standort wird gelesen";
  return hasCoords ? "Kein gespeicherter Ort in der Nähe" : "Standort nicht verfügbar";
}

/** Bus und Bahn: the saved places as chips, every connection of the selected place as an expanded card, nearest departure first. */
export function TransitScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const tokens = useTokens();
  const { coords, refresh, resolved } = useTransitLocation();
  const overview = useTransitOverview(coords, resolved);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [editingPlace, setEditingPlace] = useState<TransitOverviewPlace | null>(null);
  const [editingConnection, setEditingConnection] = useState<TransitActiveConnection | null>(null);
  const [placeForm, setPlaceForm] = useState<PlaceForm>(initialPlaceForm);
  const [editPlaceForm, setEditPlaceForm] = useState<PlaceForm>(initialPlaceForm);
  const [connectionForm, setConnectionForm] = useState<ConnectionForm>(initialConnectionForm);

  const places = overview.data?.places ?? [];
  const activePlace = places.find((place) => place.id === overview.data?.activePlaceId) ?? null;
  const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? activePlace ?? places[0] ?? null;
  const detailPlace = places.find((place) => place.id === detailPlaceId) ?? null;
  const selectedConnectionPlace = places.find((place) => place.connections.some((connection) => connection.id === selectedConnectionId)) ?? null;
  const selectedConnection = selectedConnectionPlace?.connections.find((connection) => connection.id === selectedConnectionId) ?? null;
  const departures = selectedPlace ? sortByDeparture(selectedPlace.connections) : [];

  const actions = useTransitActions({
    getCoords: async () => coords ?? refresh(),
    onConnectionRemoved: () => setSelectedConnectionId(null),
    onConnectionSaved: () => {
      setConnectionForm(initialConnectionForm);
      setConnectionOpen(false);
    },
    onConnectionUpdated: () => {
      setEditingConnection(null);
      setConnectionForm(initialConnectionForm);
    },
    onPlaceRemoved: (place) => {
      if (detailPlaceId === place.id) setDetailPlaceId(null);
      if (selectedPlaceId === place.id) setSelectedPlaceId(null);
      if (editingPlace?.id === place.id) setEditingPlace(null);
    },
    onPlaceSaved: (place) => {
      setPlaceForm(initialPlaceForm);
      setPlaceOpen(false);
      setSelectedPlaceId(place.id);
    },
    onPlaceUpdated: (place) => {
      setEditingPlace(null);
      setEditPlaceForm(initialPlaceForm);
      setSelectedPlaceId(place.id);
    }
  });

  const placeResults = useStopSearch(placeForm.centerQuery, Boolean(placeForm.centerStop));
  const editPlaceResults = useStopSearch(editPlaceForm.centerQuery, Boolean(editPlaceForm.centerStop));
  const originResults = useStopSearch(connectionForm.originQuery, Boolean(connectionForm.originStop));
  const destinationResults = useStopSearch(connectionForm.destinationQuery, Boolean(connectionForm.destinationStop));

  const openAddConnection = () => {
    setConnectionForm(initialConnectionForm);
    setConnectionOpen(true);
  };

  if (!overview.data && (overview.isLoading || !resolved)) return <StateView title="Verbindungen werden geladen" type="loading" />;
  if (overview.isError && !overview.data) return <StateView actionLabel="Erneut versuchen" message={overview.error.message} onAction={() => overview.refetch()} title="Bus und Bahn konnte nicht geladen werden" type="error" />;

  const connectionCount = places.reduce((total, place) => total + place.connections.length, 0);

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

      <PlaceFormSheet
        form={placeForm}
        hasCoords={Boolean(coords)}
        loading={actions.createPlace.isPending}
        onChange={setPlaceForm}
        onClose={() => setPlaceOpen(false)}
        onSubmit={() => actions.createPlace.mutate(placeForm)}
        results={placeResults}
        submitLabel="Ort speichern"
        title="Ort anlegen"
        visible={placeOpen}
      />
      <PlaceFormSheet
        form={editPlaceForm}
        hasCoords={Boolean(coords)}
        hintText={editPlaceForm.centerStop ? "Die ausgewählte Haltestelle wird als neuer Mittelpunkt gespeichert." : "Ohne neue Haltestelle bleibt der bisherige Mittelpunkt erhalten."}
        loading={actions.updatePlace.isPending}
        onChange={setEditPlaceForm}
        onClose={() => {
          setEditingPlace(null);
          setEditPlaceForm(initialPlaceForm);
        }}
        onSubmit={() => editingPlace && actions.updatePlace.mutate({ form: editPlaceForm, place: editingPlace })}
        results={editPlaceResults}
        submitLabel="Änderungen speichern"
        title="Ort bearbeiten"
        visible={Boolean(editingPlace)}
      />
      <ConnectionFormSheet
        destinationResults={destinationResults}
        form={connectionForm}
        loading={actions.createConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setConnectionOpen(false)}
        onSubmit={() => selectedPlace && actions.createConnection.mutate({ form: connectionForm, place: selectedPlace })}
        originResults={originResults}
        submitLabel="Verbindung speichern"
        title="Verbindung anlegen"
        visible={connectionOpen}
      />
      <ConnectionFormSheet
        destinationResults={destinationResults}
        form={connectionForm}
        loading={actions.updateConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setEditingConnection(null)}
        onSubmit={() => editingConnection && actions.updateConnection.mutate({ connection: editingConnection, form: connectionForm })}
        originResults={originResults}
        submitLabel="Änderungen speichern"
        title="Verbindung bearbeiten"
        visible={Boolean(editingConnection)}
      />
      <PlaceDetailSheet
        loading={actions.removePlace.isPending || actions.updatePlace.isPending}
        onClose={() => setDetailPlaceId(null)}
        onDelete={(place) =>
          showAlert("Ort löschen", `${place.name} inklusive Verbindungen löschen?`, [
            { style: "cancel", text: "Abbrechen" },
            { onPress: () => actions.removePlace.mutate(place), style: "destructive", text: "Löschen" }
          ])
        }
        onEdit={(place) => {
          setEditPlaceForm(formFromPlace(place));
          setEditingPlace(place);
          setDetailPlaceId(null);
        }}
        place={detailPlace}
      />
      <ConnectionDetailSheet
        connection={selectedConnection}
        loading={actions.removeConnection.isPending || actions.updateConnection.isPending}
        onClose={() => setSelectedConnectionId(null)}
        walkMinutes={selectedConnectionPlace?.walkMinutes ?? null}
        onDelete={(connection) =>
          showAlert("Verbindung löschen", `${connection.name} löschen?`, [
            { style: "cancel", text: "Abbrechen" },
            { onPress: () => actions.removeConnection.mutate(connection), style: "destructive", text: "Löschen" }
          ])
        }
        onEdit={(connection) => {
          setConnectionForm(formFromConnection(connection));
          setEditingConnection(connection);
          setSelectedConnectionId(null);
        }}
      />
    </>
  );
}
