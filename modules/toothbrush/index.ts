import { requireOptionalNativeModule } from "expo";

/** One stored record of the brush, all bytes as hex. Kotlin only reads and keeps them, TypeScript decodes. */
export type RawBrushRecord = {
  /** Hash of the address of the brush, the address itself stays on the phone. */
  brushId: string;
  /** FF22, seconds on the clock of the brush when it was read. */
  clock: string;
  /** FF02: model, protocol, firmware. */
  info: string;
  /** Id of the stored record, to acknowledge it. */
  key: string;
  /** Phone time of the read in milliseconds. */
  readAt: number;
  /** FF29. */
  record: string;
};

/** The connected brush. */
export type BrushStatus = {
  battery: number | null;
  info: string;
  lastFetchAt: number | null;
  name: string;
};

/** A brush the search found, with its latest record. */
export type FoundBrush = { battery: number | null; latest: RawBrushRecord | null; name: string; info: string };

type ToothbrushNativeApi = {
  ackRecords: (keys: string[]) => void;
  /** Makes the brush of the last search the connected one. */
  connect: () => void;
  /** Reads the connected brush. False when it was not reachable, rejects with `SESSIONS_REFUSED` when it kept its sessions. */
  fetchNow: () => Promise<boolean>;
  forget: () => void;
  pendingRecords: () => RawBrushRecord[];
  search: () => Promise<FoundBrush | null>;
  status: () => BrushStatus | null;
};

/** The native module, or null on iOS and in builds made before the module existed. */
export const ToothbrushNative = requireOptionalNativeModule<ToothbrushNativeApi>("Toothbrush");
