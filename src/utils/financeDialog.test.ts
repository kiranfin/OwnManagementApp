import { FinanceDialog } from "../types";
import { DIALOG_POLL_MS, DIALOG_TIMEOUT_MS, DialogPhase, runDialog } from "./financeDialog";

function setup(answers: FinanceDialog<string>[], options: { cancelAfter?: number; failStart?: boolean } = {}) {
  const phases: DialogPhase<string>[] = [];
  const sleeps: number[] = [];
  const queue = [...answers];
  let clock = 0;

  const run = () =>
    runDialog<string>({
      isCancelled: () => options.cancelAfter !== undefined && sleeps.length >= options.cancelAfter,
      now: () => clock,
      onPhase: (phase) => phases.push(phase),
      poll: jest.fn(async () => queue.shift() as FinanceDialog<string>),
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
      start: async () => {
        if (options.failStart) throw new Error("Keine Verbindung");
        return queue.shift() as FinanceDialog<string>;
      }
    });

  return { phases, run, sleeps };
}

describe("runDialog", () => {
  it("finishes at once when the bank needs no approval", async () => {
    const { phases, run } = setup([{ result: "ok", status: "done" }]);

    await run();

    expect(phases).toEqual([{ phase: "working" }, { phase: "done", result: "ok" }]);
  });

  it("asks again every 2 seconds while the approval is missing", async () => {
    const waiting = { challenge: "Bitte freigeben", pendingId: "p1", status: "approval" as const };
    const { phases, run, sleeps } = setup([waiting, waiting, { result: "ok", status: "done" }]);

    await run();

    expect(sleeps).toEqual([DIALOG_POLL_MS, DIALOG_POLL_MS]);
    expect(phases.map((phase) => phase.phase)).toEqual(["working", "approval", "approval", "done"]);
  });

  it("reports a failure of the bank", async () => {
    const { phases, run } = setup([{ message: "PIN falsch", status: "failed" }]);

    await run();

    expect(phases.at(-1)).toEqual({ message: "PIN falsch", phase: "failed" });
  });

  it("reports an error of the request as a failure", async () => {
    const { phases, run } = setup([], { failStart: true });

    await run();

    expect(phases.at(-1)).toEqual({ message: "Keine Verbindung", phase: "failed" });
  });

  it("gives up after 5 minutes without an approval", async () => {
    const waiting = { challenge: "Bitte freigeben", pendingId: "p1", status: "approval" as const };
    const { phases, run, sleeps } = setup(Array.from({ length: 400 }, () => waiting));

    await run();

    expect(sleeps.length).toBeLessThanOrEqual(DIALOG_TIMEOUT_MS / DIALOG_POLL_MS + 1);
    expect(phases.at(-1)).toMatchObject({ phase: "failed" });
  });

  it("stops silently when it was cancelled", async () => {
    const waiting = { challenge: "Bitte freigeben", pendingId: "p1", status: "approval" as const };
    const { phases, run } = setup([waiting, waiting], { cancelAfter: 1 });

    await run();

    expect(phases.map((phase) => phase.phase)).toEqual(["working", "approval"]);
  });
});
