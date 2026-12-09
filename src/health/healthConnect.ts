import { Platform } from "react-native";
import { aggregateRecord, getGrantedPermissions, getSdkStatus, initialize, Permission, readRecords, requestPermission, SdkAvailabilityStatus } from "react-native-health-connect";
import { WeightPoint } from "../types";
import { parseIsoDate, toIsoDate } from "../utils/todoDates";

/** What the app reads. Nothing is ever written to Health Connect. */
export const HEALTH_PERMISSIONS: Permission[] = [
  { accessType: "read", recordType: "Steps" },
  { accessType: "read", recordType: "ActiveCaloriesBurned" },
  { accessType: "read", recordType: "Weight" }
];

export type DayActivity = { activeKcal: number; steps: number };

/** Health Connect exists on Android only, and only when the system or the Google app provides it. */
export async function isHealthConnectAvailable() {
  if (Platform.OS !== "android") return false;
  try {
    return (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE;
  } catch (error) {
    // The native module is missing in builds without it, which simply means "not available".
    console.warn("Health Connect nicht erreichbar", error);
    return false;
  }
}

/** True when all three permissions are granted. */
export async function hasHealthPermissions() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  const granted = await getGrantedPermissions();
  return HEALTH_PERMISSIONS.every((wanted) => granted.some((entry) => "recordType" in entry && entry.recordType === wanted.recordType && entry.accessType === wanted.accessType));
}

/** Opens the system permission dialog. Resolves to true when everything was granted. */
export async function requestHealthPermissions() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  await requestPermission(HEALTH_PERMISSIONS);
  return hasHealthPermissions();
}

/** Start and end of a calendar day in local time, as the ISO strings Health Connect expects. */
export function dayRange(day: string) {
  const start = parseIsoDate(day) ?? new Date();
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  return { endTime: end.toISOString(), startTime: start.toISOString() };
}

/** Steps and active kilocalories of one day, summed over all apps that write to Health Connect. */
export async function readDayActivity(day: string): Promise<DayActivity> {
  const timeRangeFilter = { operator: "between", ...dayRange(day) } as const;
  const [steps, energy] = await Promise.all([
    aggregateRecord({ recordType: "Steps", timeRangeFilter }),
    aggregateRecord({ recordType: "ActiveCaloriesBurned", timeRangeFilter })
  ]);
  return { activeKcal: Math.round(energy.ACTIVE_CALORIES_TOTAL.inKilocalories), steps: Math.round(steps.COUNT_TOTAL) };
}

type WeightRecordLike = { time: string; weight: { inKilograms: number } };

/** The latest weight of every day, in kilograms with one decimal. */
export function latestWeightPerDay(records: WeightRecordLike[]): WeightPoint[] {
  const latest = new Map<string, { kg: number; time: number }>();
  for (const record of records) {
    const time = new Date(record.time).getTime();
    const day = toIsoDate(new Date(record.time));
    const known = latest.get(day);
    if (!known || time > known.time) latest.set(day, { kg: Math.round(record.weight.inKilograms * 10) / 10, time });
  }
  return [...latest.entries()].map(([day, value]) => ({ day, kg: value.kg })).sort((a, b) => a.day.localeCompare(b.day));
}

/** Weights of the last `days` days. */
export async function readRecentWeights(days: number): Promise<WeightPoint[]> {
  const startTime = new Date(Date.now() - days * 86_400_000).toISOString();
  const { records } = await readRecords("Weight", { timeRangeFilter: { operator: "after", startTime } });
  return latestWeightPerDay(records);
}
