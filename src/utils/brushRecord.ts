import type { RawBrushRecord } from "../../modules/toothbrush";
import { BrushingInput } from "../types";
import { brushingDay } from "./brushing";

/**
 * Decoder of the session record of an Oral-B iO (characteristic FF29). The layout is unofficial, from
 * https://github.com/thomasgregg/oralb-ha/blob/main/docs/protocol.md, for protocol 7 and newer.
 */

export type DecodedRecord =
  | { input: BrushingInput; status: "session" }
  /** Nothing to store, now or later. */
  | { status: "skipped" }
  /** A brush this app version cannot read yet, the record is kept. */
  | { status: "unsupported" };

const SUPPORTED_PROTOCOLS = [7, 8, 9];
const MIN_RECORD_BYTES = 20;
/** Shorter runs are a test or a slip, not a brushing. */
const MIN_DURATION_SEC = 30;
const MAX_DURATION_SEC = 60 * 60;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
/** An empty slot repeats one of these bytes. */
const FILLERS = [0x00, 0x44, 0xff];
const SESSION_ID_BITS = 0x1fff;
const PRESSURE_STEP_MN = 100;
const TENTHS = 10;
const MAX_PERCENT = 100;

export function hexBytes(hex: string) {
  return (hex.match(/[0-9a-f]{2}/gi) ?? []).map((pair) => parseInt(pair, 16));
}

/** Protocol version of the brush from FF02, null when it could not be read. */
export function brushProtocol(info: string) {
  return hexBytes(info)[1] ?? null;
}

export const isSupportedProtocol = (protocol: number | null) => protocol !== null && SUPPORTED_PROTOCOLS.includes(protocol);

const word = (bytes: number[], at: number) => bytes[at] + bytes[at + 1] * 0x100;
const longWord = (bytes: number[], at: number) => word(bytes, at) + word(bytes, at + 2) * 0x10000;

/** The fields of a record, null for an empty one. */
export function parseBrushRecord(hex: string) {
  const bytes = hexBytes(hex);
  if (bytes.length < MIN_RECORD_BYTES || FILLERS.some((filler) => bytes.every((byte) => byte === filler))) return null;
  return {
    avgPressureMn: bytes[14] * PRESSURE_STEP_MN,
    batteryEnd: bytes[20] !== undefined && bytes[20] <= MAX_PERCENT ? bytes[20] : null,
    durationSec: word(bytes, 8),
    highPressureSec: Math.round(word(bytes, 10) / TENTHS),
    lowPressureSec: Math.round(word(bytes, 12) / TENTHS),
    maxPressureMn: bytes[15] * PRESSURE_STEP_MN,
    mode: bytes[19],
    sessionId: word(bytes, 4) & SESSION_ID_BITS,
    /** Seconds on the clock of the brush. */
    start: longWord(bytes, 0)
  };
}

/**
 * The phone time the brushing started: as long before the read as the clock of the brush says. That works
 * even when the clock is set wrong. Null when the result is in the future or older than a month.
 */
function startedAt(start: number, clock: string, readAt: number) {
  const bytes = hexBytes(clock);
  if (bytes.length < 4) return null;
  const age = (longWord(bytes, 0) - start) * 1000;
  return age >= 0 && age <= MAX_AGE_MS ? new Date(readAt - age) : null;
}

/** Turns a stored record into a brushing for the backend. */
export function decodeBrushRecord(raw: RawBrushRecord): DecodedRecord {
  if (!isSupportedProtocol(brushProtocol(raw.info))) return { status: "unsupported" };
  const record = parseBrushRecord(raw.record);
  if (!record || record.durationSec < MIN_DURATION_SEC || record.durationSec > MAX_DURATION_SEC) return { status: "skipped" };
  const start = startedAt(record.start, raw.clock, raw.readAt);
  if (!start) return { status: "skipped" };

  const { batteryEnd, sessionId, start: brushStart, ...values } = record;
  return {
    input: {
      ...values,
      ...(batteryEnd === null ? {} : { batteryEnd }),
      clientId: `brush-${raw.brushId}-${brushStart}-${sessionId}`,
      day: brushingDay(start),
      source: "BRUSH",
      startedAt: start.toISOString()
    },
    status: "session"
  };
}
