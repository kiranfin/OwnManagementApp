export type SleepSource = "HEALTH_CONNECT" | "MANUAL" | "PHONE";
export type SleepConfidence = "OK" | "UNSURE";
/** Where the app takes sleep from: both (watch first), only the phone, only Health Connect. */
export type SleepSourceMode = "AUTO" | "PHONE" | "WATCH";
export type SleepStageKind = "awake" | "deep" | "light" | "rem";

/** A short phase awake inside the night. */
export type SleepAwakening = { at: string; min: number };
export type SleepStage = { endAt: string; stage: SleepStageKind; startAt: string };
export type PreSleepApp = { label: string; min: number };

/** One night as the backend stores it, under the day the user woke up. Times are ISO strings. */
export type SleepNight = {
  asleepMin: number;
  awakenings: SleepAwakening[];
  awakeMin: number;
  bedAt: string;
  confidence: SleepConfidence;
  corrected: boolean;
  day: string;
  firstApp: string | null;
  ignored: boolean;
  /** When the phone was put away and picked up again, as the phone alone worked it out (no sleep latency). Null when nothing was kept. */
  phoneBedAt: string | null;
  phoneWakeAt: string | null;
  preSleepApps: PreSleepApp[] | null;
  preSleepMin: number | null;
  source: SleepSource;
  stages: SleepStage[] | null;
  wakeAt: string;
};

/** What the app sends for a night (the backend adds `day` from the route and `ignored` and `corrected` default to false). */
export type SleepNightInput = Omit<SleepNight, "day" | "firstApp" | "phoneBedAt" | "phoneWakeAt" | "preSleepApps" | "preSleepMin" | "stages" | "corrected" | "ignored"> & {
  clientId: string;
  corrected?: boolean;
  firstApp?: string;
  ignored?: boolean;
  phoneBedAt?: string;
  phoneWakeAt?: string;
  preSleepApps?: PreSleepApp[];
  preSleepMin?: number;
  stages?: SleepStage[];
};
