import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "react-native";
import { logWidget } from "./widgetLog";

/** Width divided by height of each photo, by its link. */
export type PhotoRatios = Record<string, number>;

const STORAGE_KEY = "widget-photo-ratios";
/** Enough for the dishes of a few weeks and every cover, small enough to read at once. */
const MAX_ENTRIES = 300;
/** Longest a single measure may take: it runs inside the widget task, which the system stops after 30 seconds. */
const MEASURE_TIMEOUT_MS = 5000;

let known: Map<string, number> | null = null;

function parseRatios(raw: string | null): [string, number][] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const entries = parsed && typeof parsed === "object" ? Object.entries(parsed) : [];
    return entries.filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] > 0);
  } catch (error) {
    console.warn("Widget: gespeicherte Fotomaße sind beschädigt und werden verworfen", error);
    return [];
  }
}

async function loadKnown() {
  if (known) return known;
  known = new Map(parseRatios(await AsyncStorage.getItem(STORAGE_KEY)));
  return known;
}

async function saveKnown(ratios: Map<string, number>) {
  const kept = [...ratios.entries()].slice(-MAX_ENTRIES);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(kept)));
}

function pick(ratios: Map<string, number>, urls: readonly (string | null)[]): PhotoRatios {
  return Object.fromEntries(
    urls.flatMap((url) => {
      const ratio = url ? ratios.get(url) : undefined;
      return url && ratio ? [[url, ratio]] : [];
    })
  );
}

async function measure(url: string): Promise<number | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), MEASURE_TIMEOUT_MS));
  const size = Image.getSize(url).then(
    ({ height, width }) => (height > 0 && width > 0 ? width / height : null),
    (error: unknown) => {
      // The widget then crops with the default ratio of its module, the photo is still shown.
      logWidget(`Foto nicht messbar ${url}`, error);
      return null;
    }
  );
  return Promise.race([size, timeout]);
}

/** The ratios of these photos that were measured before, without a download. For the draw from the cache. */
export async function knownPhotoRatios(urls: readonly (string | null)[]): Promise<PhotoRatios> {
  return pick(await loadKnown(), urls);
}

/**
 * Measures the photos without a ratio yet (each is downloaded once) and returns the ratios of all of them. The widget
 * library scales a photo to the size it is given, so without the real ratio "cover" would squash it.
 */
export async function measurePhotoRatios(urls: readonly (string | null)[]): Promise<PhotoRatios> {
  const ratios = await loadKnown();
  const missing = [...new Set(urls.filter((url): url is string => url !== null && !ratios.has(url)))];
  const measured = await Promise.all(missing.map(async (url) => [url, await measure(url)] as const));
  const added = measured.filter((entry): entry is readonly [string, number] => entry[1] !== null);
  if (added.length) {
    added.forEach(([url, ratio]) => ratios.set(url, ratio));
    await saveKnown(ratios);
  }
  return pick(ratios, urls);
}
