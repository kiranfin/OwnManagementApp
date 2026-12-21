import { Platform } from "react-native";
import { UsageEvent, UsageEventsNative } from "../../modules/usage-events";

/** False on iOS and in builds made before the native module existed. */
export const isUsageEventsAvailable = () => Platform.OS === "android" && UsageEventsNative !== null;

/** True once the user switched on "Nutzungsdatenzugriff" for the app in the Android settings. */
export function hasUsageAccess() {
  return isUsageEventsAvailable() && UsageEventsNative?.hasAccess() === true;
}

/** Opens the Android screen where the user grants the access. It cannot be asked for in a dialog. */
export function openUsageAccessSettings() {
  UsageEventsNative?.openAccessSettings();
}

/** Usage events of a time range (epoch ms), empty without access. */
export async function readUsageEvents(from: number, to: number): Promise<UsageEvent[]> {
  if (!hasUsageAccess() || !UsageEventsNative) return [];
  return UsageEventsNative.readEvents(from, to);
}

/** Readable app names by package name, the package name stays for apps that cannot be resolved. */
export async function readAppLabels(packages: string[]): Promise<Map<string, string>> {
  if (!UsageEventsNative || packages.length === 0) return new Map();
  return new Map(Object.entries(await UsageEventsNative.appLabels(packages)));
}

/** Epoch ms of the next alarm of the clock app, null without one. */
export function nextAlarmAt() {
  return isUsageEventsAvailable() ? (UsageEventsNative?.nextAlarm() ?? null) : null;
}
