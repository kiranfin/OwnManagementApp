import { requireOptionalNativeModule } from "expo";

/** One entry of the Android usage event log, reduced to what the sleep detection needs. */
export type UsageEvent = {
  kind: "app" | "screenOff" | "screenOn" | "unlock";
  /** Package name, only for `app`. */
  pkg: string | null;
  /** Epoch milliseconds. */
  t: number;
};

type UsageEventsNativeApi = {
  appLabels: (packages: string[]) => Promise<Record<string, string>>;
  hasAccess: () => boolean;
  nextAlarm: () => number | null;
  openAccessSettings: () => void;
  readEvents: (fromMs: number, toMs: number) => Promise<UsageEvent[]>;
};

/** The native module, or null on iOS and in builds made before the module existed. */
export const UsageEventsNative = requireOptionalNativeModule<UsageEventsNativeApi>("UsageEvents");
