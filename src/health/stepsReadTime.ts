import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "health-steps-read-at";

/** Remembers when the app last read the steps from Health Connect, so the widget can say how old its number is. */
export async function saveStepsReadTime(time: number) {
  await AsyncStorage.setItem(KEY, String(time));
}

/** The time of the last read by the app, null before the first one. */
export async function readStepsReadTime() {
  const value = Number(await AsyncStorage.getItem(KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}
