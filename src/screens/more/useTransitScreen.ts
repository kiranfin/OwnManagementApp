import { useState } from "react";
import {
  ConnectionForm,
  formFromConnection,
  formFromPlace,
  initialConnectionForm,
  initialPlaceForm,
  PlaceForm
} from "../../components/transit/transitForms";
import { useStopSearch, useTransitActions, useTransitLocation, useTransitOverview } from "../../hooks/useTransit";
import { showAlert } from "../../store/alert.store";
import { TransitActiveConnection, TransitOverviewPlace } from "../../types";
import { formatDistance, sortByDeparture } from "../../utils/transit";

export function locationHint(active: TransitOverviewPlace | null, hasCoords: boolean, resolved: boolean) {
  if (active) return `Du bist in ${active.name}, Radius ${formatDistance(active.radiusKm)}`;
  if (!resolved) return "Standort wird gelesen";
  return hasCoords ? "Kein gespeicherter Ort in der Nähe" : "Standort nicht verfügbar";
}

/** Everything Bus und Bahn knows apart from its layout: places, departures, the forms of its sheets and what changes them. */
export function useTransitScreen() {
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

  const connectionCount = places.reduce((total, place) => total + place.connections.length, 0);

  const askRemovePlace = (place: TransitOverviewPlace) =>
    showAlert("Ort löschen", `${place.name} inklusive Verbindungen löschen?`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => actions.removePlace.mutate(place), style: "destructive", text: "Löschen" }
    ]);

  const askRemoveConnection = (connection: TransitActiveConnection) =>
    showAlert("Verbindung löschen", `${connection.name} löschen?`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => actions.removeConnection.mutate(connection), style: "destructive", text: "Löschen" }
    ]);

  const openEditConnection = (connection: TransitActiveConnection) => {
    setConnectionForm(formFromConnection(connection));
    setEditingConnection(connection);
    setSelectedConnectionId(null);
  };

  const openEditPlace = (place: TransitOverviewPlace) => {
    setEditPlaceForm(formFromPlace(place));
    setEditingPlace(place);
    setDetailPlaceId(null);
  };

  return {
    actions,
    activePlace,
    askRemoveConnection,
    askRemovePlace,
    connectionCount,
    connectionForm,
    connectionOpen,
    coords,
    departures,
    detailPlace,
    editPlaceForm,
    editPlaceResults,
    editingConnection,
    editingPlace,
    destinationResults,
    openAddConnection,
    openEditConnection,
    openEditPlace,
    originResults,
    overview,
    placeForm,
    placeOpen,
    placeResults,
    places,
    refresh,
    resolved,
    selectedConnection,
    selectedConnectionPlace,
    selectedPlace,
    setConnectionForm,
    setConnectionOpen,
    setDetailPlaceId,
    setEditPlaceForm,
    setEditingConnection,
    setEditingPlace,
    setPlaceForm,
    setPlaceOpen,
    setSelectedConnectionId,
    setSelectedPlaceId
  };
}

export type TransitScreenState = ReturnType<typeof useTransitScreen>;
