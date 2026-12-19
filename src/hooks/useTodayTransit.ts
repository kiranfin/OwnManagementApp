import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { transitApi } from "../api/transit.api";
import { useAuthStore } from "../store/auth.store";
import { TransitActiveConnection } from "../types";
import { saveLastLocation } from "../widgets/lastLocation";
import { useFocusedPollInterval } from "./useScreenTimers";

type Coordinates = { latitude: number; longitude: number };

/** The transit widget shows two departures: side by side when wide, big plus a line next to a birthday. */
const PREVIEW_COUNT = 2;
const REFETCH_MS = 45_000;
/** Departures this young are shown again without a request when Heute comes back into view. */
const STALE_MS = 30_000;
/** A position this young is good enough to find the nearest place. Saves a GPS fix on every return to Heute. */
const LAST_KNOWN_MAX_AGE_MS = 2 * 60_000;
/** About 100 m. Small GPS jitter keeps the same key, so the cached departures are reused instead of loaded again. */
const COORDINATE_DECIMALS = 3;

const roundCoordinate = (value: number) => Number(value.toFixed(COORDINATE_DECIMALS));

function departureTimestamp(connection: TransitActiveConnection) {
  const value = connection.live?.realtimeDeparture ?? connection.live?.plannedDeparture ?? null;
  const timestamp = value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

/**
 * Departures for Heute: reads the location, loads the overview of the nearest saved place and returns its next
 * departures, sorted. `readLocation` runs again when the screen comes back into focus or is refreshed.
 */
export function useTodayTransit() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const pollInterval = useFocusedPollInterval(REFETCH_MS);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [located, setLocated] = useState(false);

  const readLocation = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return;
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const next = { latitude: roundCoordinate(position.coords.latitude), longitude: roundCoordinate(position.coords.longitude) };
      // Same rounded place: keep the object, so nothing re-renders and no new query starts.
      setCoords((current) => (current?.latitude === next.latitude && current.longitude === next.longitude ? current : next));
      void saveLastLocation(next);
    } catch (error) {
      // No location (GPS off, timeout) only costs the departures, it must never stop the rest of Heute.
      console.warn("Standort konnte nicht gelesen werden", error);
    } finally {
      setLocated(true);
    }
  }, []);

  useEffect(() => {
    void readLocation();
  }, [readLocation]);

  const overview = useQuery({
    enabled: Boolean(token && userId && coords),
    queryFn: () => transitApi.overview(token, coords ?? undefined),
    queryKey: ["transit", "overview", "today", userId, coords?.latitude, coords?.longitude],
    refetchInterval: pollInterval,
    staleTime: STALE_MS
  });

  const place = overview.data?.places.find((item) => item.id === overview.data?.activePlaceId) ?? null;
  const departures = [...(place?.connections ?? [])].sort((left, right) => departureTimestamp(left) - departureTimestamp(right)).slice(0, PREVIEW_COUNT);

  // Waiting for the first position or for the departures. Without a position (no permission, GPS off) the wait is over.
  const loading = !located || (Boolean(coords) && overview.isLoading);
  const emptyText = loading ? "Standort wird gelesen" : coords ? "Kein Ort im Radius" : "Standort nicht verfügbar";

  return {
    departures,
    emptyText,
    loading,
    placeName: place?.name ?? null,
    walkMinutes: place?.walkMinutes ?? null,
    readLocation
  };
}
