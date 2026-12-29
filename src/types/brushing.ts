/** Toothbrushing types. They mirror `OwnManagementBackend/src/nutrition/brushing`. */

/** Read from the toothbrush or typed in. */
export type BrushingSource = "BRUSH" | "MANUAL";

/** One brushing as the backend stores it. Pressure values, mode and battery are null for a typed entry. */
export type BrushingSession = {
  /** Pressure in millinewton. */
  avgPressureMn: number | null;
  batteryEnd: number | null;
  clientId: string;
  /** Day the brushing counts for, before 05:00 it is the day before. */
  day: string;
  durationSec: number;
  highPressureSec: number | null;
  id: string;
  lowPressureSec: number | null;
  maxPressureMn: number | null;
  /** Mode code of the brush, see `modeName`. */
  mode: number | null;
  source: BrushingSource;
  startedAt: string;
};

type Measured = "avgPressureMn" | "batteryEnd" | "highPressureSec" | "lowPressureSec" | "maxPressureMn" | "mode";

/** What the app sends for one brushing. */
export type BrushingInput = Pick<BrushingSession, "clientId" | "day" | "durationSec" | "source" | "startedAt"> & {
  [Field in Measured]?: number;
};

/** `session` is null when the brushing was deleted before, `replacedId` is the typed entry the brush took the place of. */
export type BrushingAnswer = { replacedId: string | null; session: BrushingSession | null };
