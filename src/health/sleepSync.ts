import { QueryClient } from "@tanstack/react-query";
import { nutritionApi } from "../api/nutrition.api";
import { createTempId } from "../offline/tempId";
import { useSleepStore } from "../store/sleep.store";
import { showToast } from "../store/toast.store";
import { NutritionProfile, SleepNight, SleepNightInput } from "../types";
import { shiftDay, todayDay } from "../utils/nutritionDay";
import { sleepKey } from "../utils/sleepCache";
import { latencyFromWatch, phoneEstimate, toNightInput } from "../utils/sleep";
import { DETECTION_VERSION, DetectedNight, detectNight, HourSteps, nightWindow } from "../utils/sleepDetect";
import { hasHealthPermissions, hasSleepPermission, readSleepSessions, readStepHours } from "./healthConnect";
import { nightFromSessions } from "./sleepSessions";
import { removeNight, saveNight } from "./sleepSave";
import { hasUsageAccess, readAppLabels, readUsageEvents } from "./usageEvents";
import { UsageEvent } from "../../modules/usage-events";

/** Nights looked at on every sync. Android keeps the event log for about a week, so older nights cannot be worked out anymore. */
export const SYNC_NIGHTS = 7;
/** A night that ends today is not taken before this hour, someone who is awake at 3 a.m. has not slept yet. */
const EARLIEST_TODAY_HOUR = 5;
/** Nights this recent are looked at again, so a night taken over early is corrected once the morning is over. */
const RECHECK_NIGHTS = 2;
/** Watch nights the latency is learned from. */
const LEARN_NIGHTS = 14;

export type SleepSyncContext = {
  profile: Pick<NutritionProfile, "sleepLatencyMin" | "sleepSource">;
  queryClient: QueryClient;
  token: string;
  userId: string;
};

type Days = { from: string; list: string[]; to: string };

function wakeDays(now: Date): Days {
  const today = todayDay(now);
  const last = now.getHours() < EARLIEST_TODAY_HOUR ? shiftDay(today, -1) : today;
  return { from: shiftDay(last, -(SYNC_NIGHTS - 1)), list: Array.from({ length: SYNC_NIGHTS }, (_, index) => shiftDay(last, index - (SYNC_NIGHTS - 1))), to: last };
}

function isSettled(night: SleepNight | undefined, day: string, today: string, recheckAll: boolean) {
  if (!night) return false;
  if (night.corrected || night.ignored || night.source === "HEALTH_CONNECT") return true;
  return !recheckAll && day < shiftDay(today, -(RECHECK_NIGHTS - 1));
}

async function stepsOfWindow(from: number, to: number): Promise<HourSteps[]> {
  try {
    return (await hasHealthPermissions()) ? await readStepHours(from, to) : [];
  } catch (error) {
    // Steps only sharpen the "unsure" mark, a night is still worked out without them.
    console.warn("Schritte für die Nacht nicht lesbar", error);
    return [];
  }
}

async function fromWatch(day: string): Promise<SleepNightInput | null> {
  try {
    if (!(await hasSleepPermission())) return null;
    const { from, to } = nightWindow(day);
    return nightFromSessions(await readSleepSessions(from, to), from, to, createTempId());
  } catch (error) {
    // A watch night that cannot be read falls back to the phone estimate.
    console.warn("Schlaf aus Health Connect nicht lesbar", error);
    return null;
  }
}

async function detectDay(day: string, events: UsageEvent[], latencyMin: number): Promise<DetectedNight | null> {
  const window = nightWindow(day);
  const steps = await stepsOfWindow(window.from, window.to);
  return detectNight({ events, latencyMin, steps, tzOffsetMin: -new Date(window.to).getTimezoneOffset(), ...window });
}

function sameNight(stored: SleepNight | undefined, input: SleepNightInput) {
  return stored !== undefined && stored.bedAt === input.bedAt && stored.wakeAt === input.wakeAt && stored.confidence === input.confidence && stored.source === input.source;
}

/** True when the usage log has anything in the window, so a night without a gap is a finding and not just a log that is too old. */
function logCovers(events: UsageEvent[], day: string) {
  const { from, to } = nightWindow(day);
  return events.some((event) => event.t >= from && event.t <= to);
}

/**
 * Takes over the latency the watch nights suggest, once at least three nights have a phone estimate next to them. The phone
 * estimate is only worked out for the last week, so the nights come from the backend.
 */
async function learnLatency({ profile, queryClient, token, userId }: SleepSyncContext, last: string) {
  const nights = await nutritionApi.sleep(token, shiftDay(last, -(LEARN_NIGHTS - 1)), last);
  const learned = latencyFromWatch(nights, profile.sleepLatencyMin);
  if (learned === null) return;
  queryClient.setQueryData(["nutrition", userId, "profile"], await nutritionApi.updateProfile(token, { sleepLatencyMin: learned }));
  showToast({ text: `Einschlafzeit auf ${learned} min gestellt, wie sie die Uhr zeigt.`, tone: "info" });
}

/**
 * Works out the nights of the last week that are not stored yet (and the last two again) and sends them. A night from a
 * watch wins over the phone estimate in "Automatisch", with the phone's own estimate kept next to it so the app can compare
 * both and learn the sleep latency. Corrected and ignored nights are never touched. A phone night that the detection no
 * longer finds (it was wrong) is removed.
 */
export async function syncSleep(context: SleepSyncContext) {
  const { profile, queryClient, token, userId } = context;
  const days = wakeDays(new Date());
  const today = todayDay();
  const stored = await queryClient.fetchQuery({ queryFn: () => nutritionApi.sleep(token, days.from, days.to), queryKey: sleepKey(userId, days.from, days.to), staleTime: 0 });
  const byDay = new Map(stored.map((night) => [night.day, night]));
  const recheckAll = useSleepStore.getState().detectionVersion < DETECTION_VERSION;
  const open = days.list.filter((day) => !isSettled(byDay.get(day), day, today, recheckAll));
  if (open.length === 0) return;

  const useWatch = profile.sleepSource !== "PHONE";
  const usePhone = profile.sleepSource !== "WATCH" && hasUsageAccess();
  const events = usePhone ? await readUsageEvents(nightWindow(open[0]).from, Date.now()) : [];
  const detected = new Map<string, DetectedNight>();
  const inputs = new Map<string, SleepNightInput>();

  for (const day of open) {
    const watch = useWatch ? await fromWatch(day) : null;
    const phone = usePhone ? await detectDay(day, events, profile.sleepLatencyMin) : null;
    if (watch) inputs.set(day, { ...watch, ...(phone ? phoneEstimate(phone, profile.sleepLatencyMin) : {}) });
    else if (phone) detected.set(day, phone);
  }

  const packages = [...new Set([...detected.values()].flatMap((night) => [...night.preSleepPackages.map((entry) => entry.pkg), ...(night.firstPackage ? [night.firstPackage] : [])]))];
  const labels = await readAppLabels(packages);
  for (const [day, night] of detected) inputs.set(day, toNightInput(night, labels, createTempId()));

  for (const [day, input] of inputs) {
    if (sameNight(byDay.get(day), input)) continue;
    const error = await saveNight(queryClient, token, userId, day, input);
    // A refused write is not shown: the next sync tries the night again.
    if (error) console.warn("Nacht konnte nicht gespeichert werden", day, error);
  }

  const wrong = usePhone ? open.filter((day) => !inputs.has(day) && byDay.get(day)?.source === "PHONE" && logCovers(events, day)) : [];
  for (const day of wrong) {
    const error = await removeNight(queryClient, token, userId, day);
    if (error) console.warn("Nacht konnte nicht entfernt werden", day, error);
  }

  if (recheckAll) useSleepStore.getState().setDetectionVersion(DETECTION_VERSION);
  if ([...inputs.values()].some((input) => input.source === "HEALTH_CONNECT" && input.phoneBedAt)) {
    await learnLatency(context, days.to).catch((error) => console.warn("Einschlafzeit konnte nicht gelernt werden", error));
  }
}
