import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "widget-log";
/** Enough for a few widget events with all their steps, small enough to read on a phone. */
const MAX_LINES = 60;

/** Writes one after the other, the widget task and the app both log and would overwrite each other's lines. */
let queue: Promise<void> = Promise.resolve();

function describe(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function append(line: string) {
  const lines = await readWidgetLog();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...lines, line].slice(-MAX_LINES)));
}

/**
 * Notes a step of the widget flow on the device ("added Heute 12", "drawn loading card"). Release builds show no console, and
 * the widgets run while the app is closed, so this is the only way to see afterwards what a widget did. Never throws.
 */
export function logWidget(message: string, error?: unknown) {
  const time = new Date().toLocaleTimeString("de-DE");
  const line = `${time} ${message}${error === undefined ? "" : `: ${describe(error)}`}`;
  console.log(`[widget] ${line}`);
  queue = queue.then(() => append(line)).catch((failure: unknown) => console.warn("Widget-Protokoll konnte nicht gespeichert werden", failure));
}

/** The saved lines, oldest first. */
export async function readWidgetLog(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((line): line is string => typeof line === "string") : [];
  } catch (error) {
    console.warn("Widget-Protokoll ist beschädigt und wird verworfen", error);
    return [];
  }
}

export async function clearWidgetLog() {
  await queue;
  await AsyncStorage.removeItem(STORAGE_KEY);
}
