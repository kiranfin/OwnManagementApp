import { PreSleepApp, SleepAwakening, SleepNight, SleepNightInput } from "../types";
import { shiftDay } from "./nutritionDay";
import type { DetectedNight } from "./sleepDetect";
import { parseIsoDate } from "./todoDates";

const MS_PER_MIN = 60_000;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
/** Bedtimes after midnight count as late evening of the same night, so 23:30 and 00:30 are one hour apart. */
const NOON_MIN = 12 * MINUTES_PER_HOUR;
/** Steps of the latency the app can learn, in minutes. */
export const LATENCY_STEP_MIN = 10;
export const LATENCY_MAX_MIN = 30;
export const SLEEP_GOAL_STEP_MIN = 15;
export const SLEEP_GOAL_MIN = 240;
export const SLEEP_GOAL_MAX = 720;
/** Share of the goal from which a night counts as good or fair (calendar tint, bars). */
const GOOD_SHARE = 0.9;
const FAIR_SHARE = 0.75;

export type SleepTone = "fair" | "good" | "short";

/** "7 h 25 min", "7 h", "45 min". */
export function formatDuration(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const rest = total % MINUTES_PER_HOUR;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Local minutes after midnight of an ISO time or epoch ms. */
export function minuteOfDay(value: string | number) {
  const date = new Date(value);
  return date.getHours() * MINUTES_PER_HOUR + date.getMinutes();
}

/** Minutes between putting the phone away or going to bed and waking up. */
export function inBedMinutes(night: Pick<SleepNight, "bedAt" | "wakeAt">) {
  return Math.round((Date.parse(night.wakeAt) - Date.parse(night.bedAt)) / MS_PER_MIN);
}

/** Nights that count: an ignored night is kept in the backend but never shown or averaged. */
export function sleepByDay(nights: SleepNight[]) {
  return new Map(nights.filter((night) => !night.ignored).map((night) => [night.day, night]));
}

export function sleepTone(asleepMin: number, goalMin: number): SleepTone {
  if (asleepMin >= goalMin * GOOD_SHARE) return "good";
  return asleepMin >= goalMin * FAIR_SHARE ? "fair" : "short";
}

/** The distance to the goal as the cards say it: "30 min unter dem Ziel" or "Ziel erreicht". */
export function goalGapLabel(asleepMin: number, goalMin: number) {
  const gap = goalMin - asleepMin;
  if (gap <= 0) return asleepMin > goalMin ? `${formatDuration(-gap)} über dem Ziel` : "Genau im Ziel";
  return `${formatDuration(gap)} unter dem Ziel`;
}

/** Average sleep of the days that have a night, null without any. */
export function averageAsleep(byDay: Map<string, SleepNight>, days: string[]) {
  const values = days.flatMap((day) => (byDay.has(day) ? [byDay.get(day)?.asleepMin ?? 0] : []));
  return values.length === 0 ? null : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/** Minutes missing against the goal over the days that have a night. A night above the goal does not pay it back. */
export function sleepDebt(byDay: Map<string, SleepNight>, days: string[], goalMin: number) {
  return days.reduce((sum, day) => {
    const night = byDay.get(day);
    return night ? sum + Math.max(0, goalMin - night.asleepMin) : sum;
  }, 0);
}

function bedMinuteInEvening(bedAt: string) {
  const minute = minuteOfDay(bedAt);
  return minute < NOON_MIN ? minute + MINUTES_PER_DAY : minute;
}

/** Spread of the bedtimes in minutes (standard deviation), null with fewer than three nights. */
export function bedtimeSpread(nights: SleepNight[]) {
  if (nights.length < 3) return null;
  const minutes = nights.map((night) => bedMinuteInEvening(night.bedAt));
  const mean = minutes.reduce((sum, value) => sum + value, 0) / minutes.length;
  return Math.round(Math.sqrt(minutes.reduce((sum, value) => sum + (value - mean) ** 2, 0) / minutes.length));
}

const REGULAR_MAX_SPREAD_MIN = 30;
const FAIRLY_REGULAR_MAX_SPREAD_MIN = 60;

/** Words for the rhythm row, from the spread of the bedtimes. */
export function regularityLabel(spreadMin: number | null) {
  if (spreadMin === null) return "Noch zu wenige Nächte";
  if (spreadMin <= REGULAR_MAX_SPREAD_MIN) return "Sehr regelmäßig";
  return spreadMin <= FAIRLY_REGULAR_MAX_SPREAD_MIN ? "Ziemlich regelmäßig" : "Unregelmäßig";
}

/** The average of the local times of day, as minutes after midnight (bedtimes after midnight stay after midnight). */
export function averageClockMinutes(values: number[], evening: boolean) {
  if (values.length === 0) return null;
  const shifted = values.map((value) => (evening && value < NOON_MIN ? value + MINUTES_PER_DAY : value));
  return Math.round(shifted.reduce((sum, value) => sum + value, 0) / shifted.length) % MINUTES_PER_DAY;
}

/** "23:40" from minutes after midnight. */
export function formatMinuteOfDay(minutes: number) {
  const wrapped = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(wrapped / MINUTES_PER_HOUR)).padStart(2, "0")}:${String(wrapped % MINUTES_PER_HOUR).padStart(2, "0")}`;
}

/** How the wake time relates to the alarm of the clock app, null when there is no alarm or it is far off. */
export function alarmNote(wakeAt: string, alarmAt: number | null) {
  if (alarmAt === null) return null;
  const deltaMin = Math.round((Date.parse(wakeAt) - alarmAt) / MS_PER_MIN);
  if (Math.abs(deltaMin) > 3 * MINUTES_PER_HOUR) return null;
  if (deltaMin === 0) return "Zur Weckzeit";
  return deltaMin < 0 ? `${formatDuration(-deltaMin)} vor dem Wecker` : `${formatDuration(deltaMin)} nach dem Wecker`;
}

/** Turns a detection into what the backend stores. `labels` maps package names to app names. */
export function toNightInput(detected: DetectedNight, labels: Map<string, string>, clientId: string): SleepNightInput {
  const label = (pkg: string) => labels.get(pkg) ?? pkg;
  const apps: PreSleepApp[] = detected.preSleepPackages.map((entry) => ({ label: label(entry.pkg), min: entry.min }));
  return {
    asleepMin: detected.asleepMin,
    awakenings: detected.awakenings.map((entry) => ({ at: new Date(entry.at).toISOString(), min: entry.min })),
    awakeMin: detected.awakeMin,
    bedAt: new Date(detected.bedAt).toISOString(),
    clientId,
    confidence: detected.confidence,
    firstApp: detected.firstPackage ? label(detected.firstPackage) : undefined,
    preSleepApps: apps.length > 0 ? apps : undefined,
    preSleepMin: detected.preSleepMin,
    source: "PHONE",
    wakeAt: new Date(detected.wakeAt).toISOString()
  };
}

/** What the phone alone worked out, kept next to a watch night. The bedtime is when the phone was put away, without the sleep latency. */
export function phoneEstimate(detected: DetectedNight, latencyMin: number) {
  return { phoneBedAt: new Date(detected.bedAt - latencyMin * MS_PER_MIN).toISOString(), phoneWakeAt: new Date(detected.wakeAt).toISOString() };
}

/** The phone's estimate of a night that is about to be replaced by the user's times: the kept one, or the night itself when it came from the phone. */
function keptPhoneEstimate(night: SleepNight, latencyMin: number) {
  if (night.phoneBedAt && night.phoneWakeAt) return { phoneBedAt: night.phoneBedAt, phoneWakeAt: night.phoneWakeAt };
  if (night.source !== "PHONE") return {};
  return { phoneBedAt: new Date(Date.parse(night.bedAt) - latencyMin * MS_PER_MIN).toISOString(), phoneWakeAt: night.wakeAt };
}

/** The night with times the user set. Awakenings outside the new span are dropped, the rest stays awake time. */
export function correctedNight(night: SleepNight, bedAt: string, wakeAt: string, clientId: string, latencyMin: number): SleepNightInput {
  const bed = Date.parse(bedAt);
  const wake = Date.parse(wakeAt);
  const awakenings: SleepAwakening[] = night.awakenings.filter((entry) => Date.parse(entry.at) >= bed && Date.parse(entry.at) < wake);
  const awakeMin = awakenings.reduce((sum, entry) => sum + entry.min, 0);
  return {
    asleepMin: Math.max(0, Math.round((wake - bed) / MS_PER_MIN) - awakeMin),
    awakenings,
    awakeMin,
    bedAt,
    clientId,
    confidence: "OK",
    corrected: true,
    firstApp: night.firstApp ?? undefined,
    ...keptPhoneEstimate(night, latencyMin),
    preSleepApps: night.preSleepApps ?? undefined,
    preSleepMin: night.preSleepMin ?? undefined,
    source: "MANUAL",
    wakeAt
  };
}

/** A night the user adds by hand for a day without one. */
export function manualNight(bedAt: string, wakeAt: string, clientId: string): SleepNightInput {
  const span = Math.round((Date.parse(wakeAt) - Date.parse(bedAt)) / MS_PER_MIN);
  return { asleepMin: Math.max(0, span), awakenings: [], awakeMin: 0, bedAt, clientId, confidence: "OK", corrected: true, source: "MANUAL", wakeAt };
}

/** The night put into the input shape again, with `ignored` set. A thrown away night is never replaced by an estimate. */
export function ignoredNight(night: SleepNight, clientId: string, latencyMin: number): SleepNightInput {
  return { ...correctedNight(night, night.bedAt, night.wakeAt, clientId, latencyMin), ignored: true };
}

/** The phone and the other source (watch or the user) differ from this many minutes on, at either end of the night. */
export const COMPARE_DIFF_MIN = 30;

/**
 * Compares the phone's own estimate with a watch night or the user's times. Null without an estimate or for a night that
 * came from the phone. The phone's bedtime counts with the sleep latency, as the app would have used it.
 */
export function phoneComparison(night: SleepNight, latencyMin: number) {
  if (night.source === "PHONE" || !night.phoneBedAt || !night.phoneWakeAt) return null;
  const phoneBed = new Date(Date.parse(night.phoneBedAt) + latencyMin * MS_PER_MIN).toISOString();
  const bedDiff = Math.abs(Date.parse(night.bedAt) - Date.parse(phoneBed)) / MS_PER_MIN;
  const wakeDiff = Math.abs(Date.parse(night.wakeAt) - Date.parse(night.phoneWakeAt)) / MS_PER_MIN;
  const other = night.source === "HEALTH_CONNECT" ? "Uhr" : "Deine Zeiten";
  const agrees = bedDiff < COMPARE_DIFF_MIN && wakeDiff < COMPARE_DIFF_MIN;
  const text = agrees
    ? `${other} und Handy liegen nah beieinander`
    : `Handy ${isoToClock(phoneBed)} bis ${isoToClock(night.phoneWakeAt)}, ${other} ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}`;
  return { agrees, text };
}

/** Nights of a watch looked at to learn the latency, and how many are needed before the app changes the setting. */
const WATCH_LATENCY_NIGHTS = 14;
const WATCH_LATENCY_MIN_NIGHTS = 3;
/** A gap this long between the phone put away and the watch's sleep is no latency but a wrong estimate, it is left out. */
const WATCH_LATENCY_OUTLIER_MIN = 90;

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * The sleep latency the watch nights suggest: the usual time between putting the phone away and falling asleep, in steps of
 * 10 minutes. Null while there are fewer than three nights or when it would change the setting by less than one step.
 */
export function latencyFromWatch(nights: SleepNight[], currentMin: number) {
  const gaps = nights
    .filter((night) => night.source === "HEALTH_CONNECT" && night.phoneBedAt !== null && !night.ignored)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, WATCH_LATENCY_NIGHTS)
    .map((night) => Math.round((Date.parse(night.bedAt) - Date.parse(night.phoneBedAt ?? night.bedAt)) / MS_PER_MIN))
    .filter((gap) => Math.abs(gap) <= WATCH_LATENCY_OUTLIER_MIN);
  if (gaps.length < WATCH_LATENCY_MIN_NIGHTS) return null;
  const typical = median(gaps);
  if (Math.abs(typical - currentMin) < LATENCY_STEP_MIN) return null;
  return Math.min(LATENCY_MAX_MIN, Math.max(0, Math.round(typical / LATENCY_STEP_MIN) * LATENCY_STEP_MIN));
}

/**
 * Learns the sleep latency. The user's bedtime against the moment the phone was put away is rounded to a step of
 * 10 minutes. The same value twice in a row is taken as the latency. `remember` is what to keep for the next time.
 */
export function learnLatency(previous: number | null, phoneAwayAt: string, bedAt: string) {
  const delta = Math.round((Date.parse(bedAt) - Date.parse(phoneAwayAt)) / MS_PER_MIN / LATENCY_STEP_MIN) * LATENCY_STEP_MIN;
  const remember = Math.min(LATENCY_MAX_MIN, Math.max(0, delta));
  return { latency: previous === remember ? remember : null, remember };
}

/** "23:10" of an ISO time in the phone's time zone, as the time wheel wants it. */
export function isoToClock(iso: string) {
  return formatMinuteOfDay(minuteOfDay(iso));
}

/**
 * The ISO time for a time of day of the night that ends on `day`. A bedtime from noon on belongs to the evening before,
 * earlier ones (00:30) and every wake time to `day` itself.
 */
export function clockToIso(day: string, time: string, kind: "bed" | "wake") {
  const [hours, minutes] = time.split(":").map(Number);
  const evening = kind === "bed" && hours * MINUTES_PER_HOUR + minutes >= NOON_MIN;
  const date = parseIsoDate(evening ? shiftDay(day, -1) : day) ?? new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes).toISOString();
}
