import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { AlertCircle, Check, LocateFixed, MapPin, SearchX, Trash2 } from "../../components/ui/icons";
import { weatherApi } from "../../api/weather.api";
import { Screen } from "../../components/layout/Screen";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Button } from "../../components/ui/Button";
import { IconButton } from "../../components/ui/IconButton";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { SearchField } from "../../components/ui/SearchField";
import { SectionTitle } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { useWeatherSettingsStore, WeatherSavedLocation } from "../../store/weather.store";

function asSavedSearchLocation(location: {
  displayName: string;
  id: string;
  latitude: number;
  longitude: number;
  name: string;
}): WeatherSavedLocation {
  return {
    id: location.id,
    label: location.displayName,
    latitude: location.latitude,
    longitude: location.longitude,
    name: location.name,
    source: "search"
  };
}

function formatCurrentLocationName(address: Location.LocationGeocodedAddress | null) {
  return address?.city ?? address?.district ?? address?.subregion ?? "Eigener Standort";
}

function formatCurrentLocationLabel(address: Location.LocationGeocodedAddress | null) {
  const name = formatCurrentLocationName(address);
  const parts = [name, address?.region, address?.country].filter(Boolean);

  return Array.from(new Set(parts)).join(", ");
}

/** Wetter Orte: saved cities, own location and a city search. */
export function WeatherLocationsScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const activeLocationId = useWeatherSettingsStore((state) => state.activeLocationId);
  const locations = useWeatherSettingsStore((state) => state.locations);
  const removeLocation = useWeatherSettingsStore((state) => state.removeLocation);
  const setActiveLocation = useWeatherSettingsStore((state) => state.setActiveLocation);
  const upsertLocation = useWeatherSettingsStore((state) => state.upsertLocation);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const invalidateWeather = () => {
    queryClient.invalidateQueries({ queryKey: ["weather"] });
  };

  const locationSearch = useQuery({
    enabled: Boolean(token && search.trim().length >= 2),
    queryFn: () => weatherApi.searchLocations(token, { count: 8, language: "de", query: search.trim() }),
    queryKey: ["weather", "locations", search.trim()],
    staleTime: 60 * 60 * 1000
  });

  const currentLocationMutation = useMutation({
    mutationFn: async (): Promise<WeatherSavedLocation> => {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        throw new Error("Standortfreigabe wurde nicht erlaubt.");
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const accuracy = position.coords.accuracy;

      if (typeof accuracy === "number" && accuracy > 750) {
        throw new Error(`Standortmessung ist zu ungenau (${Math.round(accuracy)} m). Bitte GPS aktivieren und erneut versuchen.`);
      }

      let address: Location.LocationGeocodedAddress | null = null;

      try {
        address =
          (
            await Location.reverseGeocodeAsync({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            })
          )[0] ?? null;
      } catch {
        address = null;
      }

      return {
        id: "current-location",
        label: formatCurrentLocationLabel(address),
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        name: formatCurrentLocationName(address),
        source: "current"
      };
    },
    onError: (error) => showAlert("Standort konnte nicht gelesen werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (location) => {
      upsertLocation(location);
      invalidateWeather();
    }
  });

  const activateLocation = (id: string) => {
    setActiveLocation(id);
    invalidateWeather();
    navigation?.goBack();
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation?.goBack()} subtitle="Speichern und schnell wechseln" title="Orte" />

      <ListGroup>
        {locations.map((location) => {
          const active = location.id === activeLocationId;
          const canRemove = locations.length > 1;

          return (
            <ListRow
              icon={active ? Check : MapPin}
              iconTone={active ? "accent" : "neutral"}
              key={location.id}
              onPress={() => activateLocation(location.id)}
              right={
                canRemove ? (
                  <IconButton
                    accessibilityLabel={`${location.name} entfernen`}
                    icon={Trash2}
                    onPress={() => {
                      removeLocation(location.id);
                      invalidateWeather();
                    }}
                    size={18}
                    tone="plain"
                  />
                ) : undefined
              }
              subtitle={location.label ?? undefined}
              title={location.name}
            />
          );
        })}
      </ListGroup>

      <Button icon={LocateFixed} loading={currentLocationMutation.isPending} onPress={() => currentLocationMutation.mutate()} variant="secondary">
        Eigenen Standort speichern
      </Button>

      <SectionTitle>Stadt suchen</SectionTitle>
      <SearchField onChangeText={setSearch} placeholder="Stadt suchen" value={search} />

      {locationSearch.isLoading ? (
        <View className="items-center py-4">
          <LoadingIndicator />
        </View>
      ) : null}

      {locationSearch.isError ? (
        <NoticePanel actionLabel="Erneut versuchen" icon={AlertCircle} message={locationSearch.error.message} onAction={() => void locationSearch.refetch()} title="Suche fehlgeschlagen" />
      ) : null}

      {locationSearch.data && !locationSearch.data.locations.length ? (
        <NoticePanel icon={SearchX} message="Prüfe die Schreibweise oder suche nach einer größeren Stadt in der Nähe." title="Kein Ort gefunden" />
      ) : null}

      {locationSearch.data?.locations.length ? (
        <ListGroup>
          {locationSearch.data.locations.map((location) => (
            <ListRow
              icon={MapPin}
              key={location.id}
              onPress={() => {
                upsertLocation(asSavedSearchLocation(location));
                setSearch("");
                invalidateWeather();
              }}
              subtitle={location.displayName ?? undefined}
              title={location.name}
              value={location.countryCode ?? undefined}
            />
          ))}
        </ListGroup>
      ) : null}
    </Screen>
  );
}
