import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { transitApi } from "../api/transit.api";
import { useAuthStore } from "../store/auth.store";
import { TransitActiveConnection } from "../types";
import { saveLastLocation } from "../widgets/lastLocation";

type Coordinates = { latitude: number; longitude: number };

/** The transit widget shows two departures: side by side when wide, big plus a line next to a birthday. */
const PREVIEW_COUNT = 2;
const REFETCH_MS = 45_000;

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
  const [coords, setCoords] = useState<Coordinates | null>(null);

  const readLocation = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return;
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(next);
      void saveLastLocation(next);
    } catch (error) {
      // No location (GPS off, timeout) only costs the departures, it must never stop the rest of Heute.
      console.warn("Standort konnte nicht gelesen werden", error);
    }
  }, []);

  useEffect(() => {
    void readLocation();
  }, [readLocation]);

  const overview = useQuery({
    enabled: Boolean(token && userId && coords),
    queryFn: () => transitApi.overview(token, coords ?? undefined),
    queryKey: ["transit", "overview", "today", userId, coords?.latitude, coords?.longitude],
    refetchInterval: REFETCH_MS
  });

  const place = overview.data?.places.find((item) => item.id === overview.data?.activePlaceId) ?? null;
  const departures = [...(place?.connections ?? [])].sort((left, right) => departureTimestamp(left) - departureTimestamp(right)).slice(0, PREVIEW_COUNT);

  return {
    departures,
    emptyText: overview.isLoading || !coords ? "Standort wird gelesen" : "Kein Ort im Radius",
    placeName: place?.name ?? null,
    walkMinutes: place?.walkMinutes ?? null,
    readLocation
  };
}
