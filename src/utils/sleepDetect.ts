import type { UsageEvent } from "../../modules/usage-events";
import { parseIsoDate } from "./todoDates";

const MS_PER_MIN = 60_000;
const MINUTES_PER_DAY = 1440;
const HOUR_MS = 60 * MS_PER_MIN;

/**
 * Version of the rules of `detectNight`. When it grows, the app works the last nights out again once, so nights that the old
 * rules got wrong (a bedtime after 03:00) are corrected. Corrected, ignored and watch nights stay.
 */
export const DETECTION_VERSION = 3;
/** A night is at least this long, otherwise the day has none ("keine Nacht erkannt"). */
export const MIN_NIGHT_MIN = 180;
/** Use inside the night of at most this long is a short awakening, not the end of the night. */
export const SHORT_USE_MIN = 10;
/** Both pieces next to a short awakening must be at least this long, so a check before the real bedtime does not stretch the night. */
const BRIDGE_PIECE_MIN = 90;
/** A short awakening only counts between 00:30 and 06:00, a look at the phone at 23:30 is the evening. */
const BRIDGE_FROM_MIN = 30;
const BRIDGE_TO_MIN = 6 * 60;
/**
 * Core of the night, 03:00 to 06:00. Every night reaches into it, whether it starts at 22:00 or at 05:00. An evening without the
 * phone (19:00 to 22:40) ends before it and a morning without the phone starts after it, so neither is taken for sleep.
 */
const CORE_FROM_MIN = 3 * 60;
const CORE_TO_MIN = 6 * 60;
/** The phone is put away for the night from 19:00 until the core of the night is over. */
const NIGHT_START_FROM_MIN = 19 * 60;
/** Window of a night: 18:00 of the day before to 14:00 of the wake day. */
const WINDOW_START_HOUR = 18;
const WINDOW_END_HOUR = 14;
/** A use without a screen off event in the log still counts for this long. */
const OPEN_USE_MS = MS_PER_MIN;
/** More steps than this in one full hour inside the night means the person was up. */
export const UNSURE_STEPS_PER_HOUR = 150;
const PRE_SLEEP_MS = HOUR_MS;
const TOP_APPS = 3;
/** Packages whose foreground events are the system itself and no use of the phone. */
const SYSTEM_PACKAGES = new Set(["com.android.systemui"]);

/** Steps of one full hour that starts at `start` (epoch ms). */
export type HourSteps = { start: number; steps: number };

export type DetectInput = {
  events: UsageEvent[];
  /** Window start and end as epoch ms (see `nightWindow`). */
  from: number;
  /** Minutes the user needs to fall asleep after putting the phone away, taken off the night. */
  latencyMin: number;
  steps: HourSteps[];
  to: number;
  /** Minutes east of UTC at the end of the window, so the clock rules follow the phone's time zone. */
  tzOffsetMin: number;
};

export type DetectedNight = {
  asleepMin: number;
  awakeMin: number;
  awakenings: { at: number; min: number }[];
  bedAt: number;
  confidence: "OK" | "UNSURE";
  /** Package of the first app after waking, null when none was seen. */
  firstPackage: string | null;
  preSleepMin: number;
  preSleepPackages: { min: number; pkg: string }[];
  wakeAt: number;
};

type Interval = { end: number; start: number };

/** Window that holds the night ending on `day`: 18:00 the evening before until 14:00, in the phone's local time. */
export function nightWindow(day: string) {
  const date = parseIsoDate(day) ?? new Date();
  return {
    from: new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, WINDOW_START_HOUR).getTime(),
    to: new Date(date.getFullYear(), date.getMonth(), date.getDate(), WINDOW_END_HOUR).getTime()
  };
}

function localMinute(time: number, tzOffsetMin: number) {
  const minutes = Math.floor(time / MS_PER_MIN) + tzOffsetMin;
  return ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** True when the minute of the day lies in [from, to), also across midnight. */
function inDayRange(minute: number, from: number, to: number) {
  return from <= to ? minute >= from && minute < to : minute >= from || minute < to;
}

function isRealUse(event: UsageEvent) {
  if (event.kind === "unlock") return true;
  return event.kind === "app" && !SYSTEM_PACKAGES.has(event.pkg ?? "");
}

/**
 * Times the phone was really used. An unlock or an app in the foreground starts a use that lasts until the screen
 * goes off. A screen that only lit up for a notification (a "blip") has no unlock or app and never counts.
 */
export function phoneUseIntervals(events: UsageEvent[], from: number, to: number): Interval[] {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  const offTimes = sorted.filter((event) => event.kind === "screenOff").map((event) => event.t);
  const uses: Interval[] = [];
  let offIndex = 0;

  for (const event of sorted) {
    if (!isRealUse(event)) continue;
    while (offIndex < offTimes.length && offTimes[offIndex] < event.t) offIndex += 1;
    const off = offTimes[offIndex];
    const end = Math.min(off ?? event.t + OPEN_USE_MS, to);
    const start = Math.max(event.t, from);
    if (end >= start && event.t <= to) uses.push({ end: Math.max(end, start + 1), start });
  }

  const merged: Interval[] = [];
  for (const use of uses.sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1];
    if (last && use.start <= last.end) last.end = Math.max(last.end, use.end);
    else merged.push({ ...use });
  }
  return merged;
}

type Candidate = { awakenings: Interval[]; end: number; start: number };

/** The gap after use `index`, widened over short awakenings next to it. */
function widen(uses: Interval[], index: number, tzOffsetMin: number): Candidate {
  const candidate: Candidate = { awakenings: [], end: uses[index + 1].start, start: uses[index].end };
  let left = index;
  let right = index + 1;
  const isBridge = (use: Interval) => use.end - use.start <= SHORT_USE_MIN * MS_PER_MIN && inDayRange(localMinute(use.start, tzOffsetMin), BRIDGE_FROM_MIN, BRIDGE_TO_MIN);

  for (let widened = true; widened; ) {
    widened = false;
    // The short use left of the night, with a long quiet piece before it.
    if (left >= 1 && isBridge(uses[left]) && uses[left].start - uses[left - 1].end >= BRIDGE_PIECE_MIN * MS_PER_MIN) {
      candidate.awakenings.unshift(uses[left]);
      candidate.start = uses[left - 1].end;
      left -= 1;
      widened = true;
    }
    if (right + 1 < uses.length && isBridge(uses[right]) && uses[right + 1].start - uses[right].end >= BRIDGE_PIECE_MIN * MS_PER_MIN) {
      candidate.awakenings.push(uses[right]);
      candidate.end = uses[right + 1].start;
      right += 1;
      widened = true;
    }
  }
  return candidate;
}

/** True when the stretch starts inside the core of the night or lasts until it. */
function reachesCore(candidate: Candidate, tzOffsetMin: number) {
  const startMin = localMinute(candidate.start, tzOffsetMin);
  if (inDayRange(startMin, CORE_FROM_MIN, CORE_TO_MIN)) return true;
  const untilCoreMin = (CORE_FROM_MIN - startMin + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return untilCoreMin * MS_PER_MIN <= candidate.end - candidate.start;
}

/** Minutes each app was in the foreground in [from, to], most used first. */
function appMinutes(events: UsageEvent[], from: number, to: number) {
  const marks = events.filter((event) => event.kind === "app" || event.kind === "screenOff").sort((a, b) => a.t - b.t);
  const totals = new Map<string, number>();

  marks.forEach((event, index) => {
    if (event.kind !== "app" || !event.pkg || SYSTEM_PACKAGES.has(event.pkg)) return;
    // A use lasts until the next app comes forward or the screen goes off.
    const end = Math.min(marks[index + 1]?.t ?? event.t + OPEN_USE_MS, to);
    const start = Math.max(event.t, from);
    if (end > start) totals.set(event.pkg, (totals.get(event.pkg) ?? 0) + (end - start));
  });

  return [...totals.entries()]
    .map(([pkg, ms]) => ({ min: Math.round(ms / MS_PER_MIN), pkg }))
    .filter((entry) => entry.min >= 1)
    .sort((a, b) => b.min - a.min)
    .slice(0, TOP_APPS);
}

function overlapMinutes(uses: Interval[], from: number, to: number) {
  const total = uses.reduce((sum, use) => sum + Math.max(0, Math.min(use.end, to) - Math.max(use.start, from)), 0);
  return Math.round(total / MS_PER_MIN);
}

function isUnsure(steps: HourSteps[], start: number, end: number) {
  return steps.some((hour) => hour.start >= start && hour.start + HOUR_MS <= end && hour.steps > UNSURE_STEPS_PER_HOUR);
}

/**
 * Works out one night from the usage events of its window: the longest stretch without real use that starts in the
 * evening or night and reaches into its core (03:00 to 06:00), widened over short awakenings. Returns null when there is
 * no such stretch of at least three hours.
 */
export function detectNight(input: DetectInput): DetectedNight | null {
  const uses = phoneUseIntervals(input.events, input.from, input.to);
  let best: Candidate | null = null;

  for (let index = 0; index + 1 < uses.length; index += 1) {
    if (!inDayRange(localMinute(uses[index].end, input.tzOffsetMin), NIGHT_START_FROM_MIN, CORE_TO_MIN)) continue;
    const candidate = widen(uses, index, input.tzOffsetMin);
    if (!reachesCore(candidate, input.tzOffsetMin)) continue;
    if (!best || candidate.end - candidate.start > best.end - best.start) best = candidate;
  }
  if (!best || best.end - best.start < MIN_NIGHT_MIN * MS_PER_MIN) return null;

  const bedAt = best.start + input.latencyMin * MS_PER_MIN;
  const awakenings = best.awakenings.map((use) => ({ at: use.start, min: Math.max(1, Math.round((use.end - use.start) / MS_PER_MIN)) }));
  const awakeMin = awakenings.reduce((sum, awakening) => sum + awakening.min, 0);
  if (best.end - bedAt < MIN_NIGHT_MIN * MS_PER_MIN) return null;
  const asleepMin = Math.round((best.end - bedAt) / MS_PER_MIN) - awakeMin;

  const firstApp = input.events.filter((event) => event.kind === "app" && event.t >= best.end - MS_PER_MIN && !SYSTEM_PACKAGES.has(event.pkg ?? "")).sort((a, b) => a.t - b.t)[0];
  return {
    asleepMin,
    awakeMin,
    awakenings,
    bedAt,
    confidence: isUnsure(input.steps, best.start, best.end) ? "UNSURE" : "OK",
    firstPackage: firstApp?.pkg ?? null,
    preSleepMin: overlapMinutes(uses, best.start - PRE_SLEEP_MS, best.start),
    preSleepPackages: appMinutes(input.events, best.start - PRE_SLEEP_MS, best.start),
    wakeAt: best.end
  };
}
