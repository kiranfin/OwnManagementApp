import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "widget-last-location";

export type WidgetCoordinates = { latitude: number; longitude: number };

/**
 * Remembers where the app last read the position. A widget cannot ask for a location, so Bus und Bahn
 * uses this one to let the backend pick the nearest place.
 */
export async function saveLastLocation(coords: WidgetCoordinates) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(coords));
  } catch (error) {
    // Best effort: without it the widget just shows the first place instead of the nearest.
    console.warn("Widget: Standort konnte nicht gespeichert werden", error);
  }
}

/** The last saved position, null when the app never read one. */
export async function readLastLocation(): Promise<WidgetCoordinates | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEY);
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<WidgetCoordinates>;
    return typeof parsed.latitude === "number" && typeof parsed.longitude === "number" ? { latitude: parsed.latitude, longitude: parsed.longitude } : null;
  } catch (error) {
    console.warn("Widget: gespeicherter Standort ist ungültig", error);
    return null;
  }
}
