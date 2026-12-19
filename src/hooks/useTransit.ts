import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { showAlert } from "../store/alert.store";
import { transitApi } from "../api/transit.api";
import { centerCoordinates, ConnectionForm, inputFromConnectionForm, PlaceForm } from "../components/transit/transitForms";
import { useAuthStore } from "../store/auth.store";
import { TransitActiveConnection, TransitOverview, TransitOverviewPlace } from "../types";
import { freshestCachedData } from "../utils/cachedPlaceholder";
import { parseWalkMinutes } from "../utils/leaveTime";
import { saveLastLocation } from "../widgets/lastLocation";
import { useFocusedPollInterval } from "./useScreenTimers";

export type Coordinates = { latitude: number; longitude: number };

/** Live data of the overview is refreshed this often (the backend caches departures for about a minute). */
const OVERVIEW_POLL_MS = 45_000;
const LAST_KNOWN_MAX_AGE_MS = 5 * 60_000;
const MIN_SEARCH_LENGTH = 2;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

function failure(title: string) {
  return (error: unknown) => showAlert(title, errorMessage(error));
}

/** Own position: the last known one right away, the exact one a moment later. */
export function useTransitLocation() {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [resolved, setResolved] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return null;

      // Last known position is available almost instantly, so distances show up right away.
      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
      if (lastKnown) {
        setCoords({ latitude: lastKnown.coords.latitude, longitude: lastKnown.coords.longitude });
        setResolved(true);
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(next);
      void saveLastLocation(next);
      return next;
    } catch {
      // No permission or no fix: the screen shows "Standort nicht verfügbar" and works without distances.
      return null;
    } finally {
      setResolved(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { coords, refresh, resolved };
}

export function useTransitOverview(coords: Coordinates | null, resolved: boolean) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const pollInterval = useFocusedPollInterval(OVERVIEW_POLL_MS);
  const queryClient = useQueryClient();

  return useQuery({
    // Wait for the location so the first response already contains distances.
    enabled: Boolean(token && userId && resolved),
    // Until then (and while a new position loads) the last overview stays, or the one Heute already has: the screen opens
    // with departures instead of a loader.
    placeholderData: (previous: TransitOverview | undefined) => previous ?? freshestCachedData<TransitOverview>(queryClient, ["transit", "overview"]),
    queryFn: () => transitApi.overview(token, coords ?? undefined),
    queryKey: ["transit", "overview", userId, coords?.latitude, coords?.longitude],
    refetchInterval: pollInterval
  });
}

/** Stop search for a text field. Stops searching once a stop is picked. */
export function useStopSearch(query: string, picked: boolean) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const term = query.trim();

  const search = useQuery({
    enabled: Boolean(token && term.length >= MIN_SEARCH_LENGTH && !picked),
    queryFn: () => transitApi.searchStops(token, term),
    queryKey: ["transit", "stops", term]
  });

  return picked ? [] : search.data?.locations ?? [];
}

type TransitHandlers = {
  getCoords: () => Promise<Coordinates | null>;
  onConnectionRemoved: () => void;
  onConnectionSaved: () => void;
  onConnectionUpdated: () => void;
  onPlaceRemoved: (place: TransitOverviewPlace) => void;
  onPlaceSaved: (place: TransitOverviewPlace | { id: string }) => void;
  onPlaceUpdated: (place: { id: string }) => void;
};

/** Every change of places and connections. The handlers let the screen close sheets and reset forms. */
export function useTransitActions(handlers: TransitHandlers) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["transit"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const createPlace = useMutation({
    mutationFn: async (form: PlaceForm) => {
      const position = centerCoordinates(form) ?? (await handlers.getCoords());
      if (!position) throw new Error("Bitte Haltestelle auswählen oder Standort freigeben.");

      return transitApi.createPlace(token, { icon: form.icon.trim() || undefined, ...position, name: form.name.trim(), radiusKm: Number(form.radiusKm), walkMinutes: parseWalkMinutes(form.walkMinutes) });
    },
    onError: failure("Ort konnte nicht erstellt werden"),
    onSuccess: (place) => {
      handlers.onPlaceSaved(place);
      invalidate();
    }
  });

  const updatePlace = useMutation({
    mutationFn: ({ form, place }: { form: PlaceForm; place: TransitOverviewPlace }) => {
      const position = centerCoordinates(form);

      return transitApi.updatePlace(token, place.id, {
        icon: form.icon.trim() || undefined,
        latitude: position?.latitude ?? place.latitude,
        longitude: position?.longitude ?? place.longitude,
        name: form.name.trim(),
        radiusKm: Number(form.radiusKm),
        walkMinutes: parseWalkMinutes(form.walkMinutes)
      });
    },
    onError: failure("Ort konnte nicht gespeichert werden"),
    onSuccess: (place) => {
      handlers.onPlaceUpdated(place);
      invalidate();
    }
  });

  const createConnection = useMutation({
    mutationFn: ({ form, place }: { form: ConnectionForm; place: TransitOverviewPlace }) =>
      transitApi.createConnection(token, place.id, { ...inputFromConnectionForm(form), sortOrder: place.connections.length }),
    onError: failure("Verbindung konnte nicht erstellt werden"),
    onSuccess: () => {
      handlers.onConnectionSaved();
      invalidate();
    }
  });

  const updateConnection = useMutation({
    mutationFn: ({ connection, form }: { connection: TransitActiveConnection; form: ConnectionForm }) =>
      transitApi.updateConnection(token, connection.id, inputFromConnectionForm(form)),
    onError: failure("Verbindung konnte nicht gespeichert werden"),
    onSuccess: () => {
      handlers.onConnectionUpdated();
      invalidate();
    }
  });

  const removePlace = useMutation({
    mutationFn: (place: TransitOverviewPlace) => transitApi.removePlace(token, place.id),
    onError: failure("Ort konnte nicht gelöscht werden"),
    onSuccess: (_result, place) => {
      handlers.onPlaceRemoved(place);
      invalidate();
    }
  });

  const removeConnection = useMutation({
    mutationFn: (connection: TransitActiveConnection) => transitApi.removeConnection(token, connection.id),
    onError: failure("Verbindung konnte nicht gelöscht werden"),
    onSuccess: () => {
      handlers.onConnectionRemoved();
      invalidate();
    }
  });

  return { createConnection, createPlace, removeConnection, removePlace, updateConnection, updatePlace };
}
