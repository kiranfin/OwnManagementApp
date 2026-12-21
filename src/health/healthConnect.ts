import { Platform } from "react-native";
import {
  aggregateGroupByDuration,
  aggregateRecord,
  BackgroundAccessPermission,
  FeatureStatus,
  getFeatureStatus,
  getGrantedPermissions,
  getSdkStatus,
  HealthConnectFeature,
  initialize,
  Permission,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus
} from "react-native-health-connect";
import { WeightPoint } from "../types";
import type { HourSteps } from "../utils/sleepDetect";
import type { SessionLike } from "./sleepSessions";
import { parseIsoDate, toIsoDate } from "../utils/todoDates";

/** What the app reads. Nothing is ever written to Health Connect. */
export const HEALTH_PERMISSIONS: Permission[] = [
  { accessType: "read", recordType: "Steps" },
  { accessType: "read", recordType: "ActiveCaloriesBurned" },
  { accessType: "read", recordType: "Weight" }
];

/** Asked only when the user turns on the watch source of the sleep page, so steps keep working without it. */
export const SLEEP_PERMISSIONS: Permission[] = [{ accessType: "read", recordType: "SleepSession" }];

/**
 * Lets the homescreen widget read today's steps while the app is closed (Android 14 and newer, or a Health Connect
 * that supports it). Optional: without it the widget shows the last value the app sent.
 */
const BACKGROUND_PERMISSION: BackgroundAccessPermission = { accessType: "read", recordType: "BackgroundAccessPermission" };

const HOURS_PER_DAY = 24;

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

/** True when this Health Connect lets apps read in the background at all. */
async function backgroundReadSupported() {
  try {
    return (await getFeatureStatus(HealthConnectFeature.READ_HEALTH_DATA_IN_BACKGROUND)) === FeatureStatus.AVAILABLE;
  } catch (error) {
    // Older Health Connect versions do not know the feature check, which means no background reads.
    console.warn("Health Connect Hintergrund nicht prüfbar", error);
    return false;
  }
}

/** Opens the system permission dialog, with background reading where it exists. Resolves to true when the three read permissions were granted. */
export async function requestHealthPermissions() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  const background = await backgroundReadSupported();
  await requestPermission(background ? [...HEALTH_PERMISSIONS, BACKGROUND_PERMISSION] : HEALTH_PERMISSIONS);
  return hasHealthPermissions();
}

/** True when the steps may be read while the app is closed (the homescreen widget). */
export async function hasBackgroundRead() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  const granted = await getGrantedPermissions();
  return granted.some((entry) => entry.recordType === BACKGROUND_PERMISSION.recordType);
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

type StepBucket = { result: { COUNT_TOTAL: number }; startTime: string };

/** Steps per local hour of the day (24 values) from hourly buckets. */
export function stepsPerHour(buckets: StepBucket[]): number[] {
  const hours = Array.from({ length: HOURS_PER_DAY }, () => 0);
  for (const bucket of buckets) {
    const hour = new Date(bucket.startTime).getHours();
    hours[hour] += Math.round(bucket.result.COUNT_TOTAL);
  }
  return hours;
}

/** Steps of one day per hour, summed over all apps that write to Health Connect. */
export async function readHourlySteps(day: string): Promise<number[]> {
  const buckets = await aggregateGroupByDuration({
    recordType: "Steps",
    timeRangeFilter: { operator: "between", ...dayRange(day) },
    timeRangeSlicer: { duration: "HOURS", length: 1 }
  });
  return stepsPerHour(buckets);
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

/** True when the sleep sessions of a watch or ring may be read. */
export async function hasSleepPermission() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  const granted = await getGrantedPermissions();
  return SLEEP_PERMISSIONS.every((wanted) => granted.some((entry) => entry.recordType === wanted.recordType && entry.accessType === wanted.accessType));
}

/** Opens the system permission dialog for sleep. Resolves to true when it was granted. */
export async function requestSleepPermission() {
  if (!(await isHealthConnectAvailable())) return false;
  await initialize();
  await requestPermission(SLEEP_PERMISSIONS);
  return hasSleepPermission();
}

/** Sleep sessions that overlap a time range (epoch ms), from every app that writes them to Health Connect. */
export async function readSleepSessions(from: number, to: number): Promise<SessionLike[]> {
  const { records } = await readRecords("SleepSession", { timeRangeFilter: { endTime: new Date(to).toISOString(), operator: "between", startTime: new Date(from).toISOString() } });
  return records.map((record) => ({ endTime: record.endTime, stages: record.stages, startTime: record.startTime }));
}

/** Steps of every full hour in a time range (epoch ms), so the sleep detection can tell that someone was up at night. */
export async function readStepHours(from: number, to: number): Promise<HourSteps[]> {
  const buckets = await aggregateGroupByDuration({
    recordType: "Steps",
    timeRangeFilter: { endTime: new Date(to).toISOString(), operator: "between", startTime: new Date(from).toISOString() },
    timeRangeSlicer: { duration: "HOURS", length: 1 }
  });
  return buckets.map((bucket) => ({ start: Date.parse(bucket.startTime), steps: Math.round(bucket.result.COUNT_TOTAL) }));
}
