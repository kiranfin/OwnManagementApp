import { FinanceDialog } from "../types";

/** The app asks the backend this often while the bank waits for the approval in its app. */
export const DIALOG_POLL_MS = 2000;
/** The backend keeps a waiting dialog for 5 minutes, there is nothing to wait for after that. */
export const DIALOG_TIMEOUT_MS = 5 * 60 * 1000;

export type DialogPhase<T> =
  | { phase: "idle" }
  | { phase: "working" }
  | { challenge: string; phase: "approval" }
  | { phase: "done"; result: T }
  | { message: string; phase: "failed" };

type DialogRunner<T> = {
  /** Reads the new answer of a waiting dialog. */
  poll: (pendingId: string) => Promise<FinanceDialog<unknown>>;
  isCancelled: () => boolean;
  onPhase: (phase: DialogPhase<T>) => void;
  sleep: (ms: number) => Promise<void>;
  /** The first call, which starts the dialog. */
  start: () => Promise<FinanceDialog<T>>;
  now?: () => number;
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Das hat nicht geklappt.");

/**
 * Runs a bank dialog to its end: the first call, then asking again every 2 seconds while the bank waits for the approval
 * in the banking app. Every step is reported through `onPhase`; a cancelled run stops without reporting anything more.
 */
export async function runDialog<T>({ isCancelled, now = Date.now, onPhase, poll, sleep, start }: DialogRunner<T>): Promise<void> {
  const deadline = now() + DIALOG_TIMEOUT_MS;

  try {
    onPhase({ phase: "working" });
    let answer = await start();

    while (answer.status === "approval") {
      if (isCancelled()) return;
      onPhase({ challenge: answer.challenge, phase: "approval" });
      await sleep(DIALOG_POLL_MS);

      if (isCancelled()) return;
      if (now() > deadline) return onPhase({ message: "Die Freigabe kam nicht an. Bitte versuch es noch einmal.", phase: "failed" });

      answer = (await poll(answer.pendingId)) as FinanceDialog<T>;
    }

    if (isCancelled()) return;
    onPhase(answer.status === "done" ? { phase: "done", result: answer.result } : { message: answer.message, phase: "failed" });
  } catch (error) {
    if (!isCancelled()) onPhase({ message: messageOf(error), phase: "failed" });
  }
}
