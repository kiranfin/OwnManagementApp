import { QueryClient } from "@tanstack/react-query";
import { useBrushStore } from "../store/brush.store";
import { decodeBrushRecord } from "../utils/brushRecord";
import { saveBrushing } from "./brushingSave";
import { ackBrushRecords, fetchFromBrush, pendingBrushRecords } from "./toothbrush";

export type BrushSyncContext = { queryClient: QueryClient; token: string; userId: string };

/**
 * Stores what the brush handed over. A record is only forgotten once it is saved or waits in the outbox, so a failed
 * request is tried again next time. Returns the number of brushings stored.
 */
export async function sendBrushRecords({ queryClient, token, userId }: BrushSyncContext) {
  let saved = 0;
  for (const raw of pendingBrushRecords()) {
    const decoded = decodeBrushRecord(raw);
    if (decoded.status === "unsupported") continue;
    if (decoded.status === "session") {
      const error = await saveBrushing(queryClient, token, userId, decoded.input);
      if (error) {
        console.warn("Ein Putzen von der Bürste konnte nicht gespeichert werden", error);
        continue;
      }
      saved += 1;
    }
    ackBrushRecords([raw.key]);
  }
  return saved;
}

/**
 * Reads the connected brush and stores what it had. Records fetched earlier are stored even when the brush is out of
 * reach now. Null without a brush or while another read runs.
 */
export async function syncBrush(context: BrushSyncContext) {
  const { fetching, setFetching, status } = useBrushStore.getState();
  if (!status || fetching) return null;
  setFetching(true);
  try {
    let reached = false;
    let failure: unknown = null;
    try {
      reached = await fetchFromBrush();
    } catch (error) {
      failure = error;
    }
    const saved = await sendBrushRecords(context);
    if (failure) throw failure;
    return { reached, saved };
  } finally {
    setFetching(false);
    useBrushStore.getState().refresh();
  }
}
