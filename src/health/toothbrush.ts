import { PermissionsAndroid, Platform } from "react-native";
import { ToothbrushNative } from "../../modules/toothbrush";

/** Android 12 has its own Bluetooth permissions, older versions would need the location. */
const MIN_ANDROID_API = 31;

/** False on iOS, on old Android versions and in builds made before the native module existed. */
export const isToothbrushSupported = () => Platform.OS === "android" && Number(Platform.Version) >= MIN_ANDROID_API && ToothbrushNative !== null;

const native = () => (isToothbrushSupported() ? ToothbrushNative : null);

/** Asks for "Geräte in der Nähe". True when the app may search and connect. */
export async function requestBrushPermission() {
  if (!isToothbrushSupported()) return false;
  const wanted = [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT];
  const answers = await PermissionsAndroid.requestMultiple(wanted);
  return wanted.every((permission) => answers[permission] === PermissionsAndroid.RESULTS.GRANTED);
}

export const readBrushStatus = () => native()?.status() ?? null;
export const searchBrush = async () => (await native()?.search()) ?? null;
export const connectFoundBrush = () => native()?.connect();
export const fetchFromBrush = async () => (await native()?.fetchNow()) ?? false;
export const pendingBrushRecords = () => native()?.pendingRecords() ?? [];
export const ackBrushRecords = (keys: string[]) => native()?.ackRecords(keys);
export const forgetBrush = () => native()?.forget();
