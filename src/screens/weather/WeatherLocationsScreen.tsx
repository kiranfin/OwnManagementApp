import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowLeft, Check, LocateFixed, MapPin, Search, Trash2 } from "../../components/ui/icons";
import { weatherApi } from "../../api/weather.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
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

export function WeatherLocationsScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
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
    onError: (error) => Alert.alert("Standort konnte nicht gelesen werden", error instanceof Error ? error.message : "Fehler"),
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
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => navigation?.goBack()} style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ArrowLeft color={colors.muted} size={18} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>Städte</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>Speichern und schnell wechseln</Text>
        </View>
      </View>

      <Card style={styles.locationList}>
        {locations.map((location) => {
          const active = location.id === activeLocationId;
          const canRemove = locations.length > 1;

          return (
            <View key={location.id} style={styles.savedRow}>
              <Pressable onPress={() => activateLocation(location.id)} style={({ pressed }) => [styles.savedButton, pressed && styles.pressed]}>
                <View style={[styles.savedIcon, { backgroundColor: active ? `${colors.primary}18` : colors.input }]}>
                  {active ? <Check color={colors.primary} size={17} strokeWidth={3} /> : <MapPin color={colors.muted} size={17} />}
                </View>
                <View style={styles.savedText}>
                  <Text style={[styles.savedTitle, { color: colors.text }]}>{location.name}</Text>
                  <Text numberOfLines={1} style={[styles.savedSubtitle, { color: colors.muted }]}>
                    {location.label}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                disabled={!canRemove}
                onPress={() => {
                  removeLocation(location.id);
                  invalidateWeather();
                }}
                style={[styles.deleteButton, { opacity: canRemove ? 1 : 0.35 }]}
              >
                <Trash2 color={colors.muted} size={17} />
              </Pressable>
            </View>
          );
        })}
      </Card>

      <Card style={styles.editorCard}>
        <Pressable
          disabled={currentLocationMutation.isPending}
          onPress={() => currentLocationMutation.mutate()}
          style={({ pressed }) => [styles.currentButton, { backgroundColor: colors.input }, pressed && styles.pressed]}
        >
          <LocateFixed color={colors.primary} size={18} />
          <Text style={[styles.currentText, { color: colors.text }]}>
            {currentLocationMutation.isPending ? "Standort wird gelesen" : "Eigenen Standort speichern"}
          </Text>
        </Pressable>

        <View style={[styles.searchBox, { backgroundColor: colors.input }]}>
          <Search color={colors.muted} size={17} />
          <TextInput
            autoCapitalize="words"
            onChangeText={setSearch}
            placeholder="Stadt suchen"
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            value={search}
          />
        </View>

        {locationSearch.data?.locations.map((location) => (
          <Pressable
            key={location.id}
            onPress={() => {
              upsertLocation(asSavedSearchLocation(location));
              setSearch("");
              invalidateWeather();
            }}
            style={({ pressed }) => [styles.resultRow, pressed && styles.pressed]}
          >
            <View style={styles.resultText}>
              <Text style={[styles.resultTitle, { color: colors.text }]}>{location.name}</Text>
              <Text style={[styles.resultSubtitle, { color: colors.muted }]} numberOfLines={1}>
                {location.displayName}
              </Text>
            </View>
            <Text style={[styles.resultMeta, { color: colors.muted }]}>{location.countryCode}</Text>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  currentButton: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14
  },
  currentText: {
    fontSize: 14,
    fontWeight: "900"
  },
  deleteButton: {
    alignItems: "center",
    height: 40,
    justifyContent: "center",
    width: 38
  },
  editorCard: {
    gap: 12
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 2,
    paddingTop: 8
  },
  headerText: {
    flex: 1
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  locationList: {
    gap: 10
  },
  pressed: {
    opacity: 0.7
  },
  resultMeta: {
    fontSize: 12,
    fontWeight: "900"
  },
  resultRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 48
  },
  resultSubtitle: {
    fontSize: 12,
    fontWeight: "700"
  },
  resultText: {
    flex: 1,
    gap: 2
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "900"
  },
  savedButton: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 52
  },
  savedIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  savedRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  savedSubtitle: {
    fontSize: 12,
    fontWeight: "700"
  },
  savedText: {
    flex: 1,
    gap: 2
  },
  savedTitle: {
    fontSize: 15,
    fontWeight: "900"
  },
  searchBox: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    minHeight: 44
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  }
});
