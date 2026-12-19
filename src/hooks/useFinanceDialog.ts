import { useCallback, useEffect, useRef, useState } from "react";
import { financeApi } from "../api/finance.api";
import { useAuthStore } from "../store/auth.store";
import { FinanceDialog } from "../types";
import { DialogPhase, runDialog } from "../utils/financeDialog";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * State of one bank dialog (connect a bank, read it now). `run` starts it with the given first call and follows the
 * approval in the banking app until it is done. Leaving the screen stops the asking, the backend drops the dialog itself.
 */
export function useFinanceDialog<T>() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const [state, setState] = useState<DialogPhase<T>>({ phase: "idle" });
  const runId = useRef(0);

  useEffect(() => {
    const current = runId;
    return () => {
      current.current += 1;
    };
  }, []);

  const run = useCallback(
    (start: () => Promise<FinanceDialog<T>>) => {
      runId.current += 1;
      const id = runId.current;

      return runDialog<T>({
        isCancelled: () => runId.current !== id,
        onPhase: setState,
        poll: (pendingId) => financeApi.pollFints(token, pendingId),
        sleep,
        start
      });
    },
    [token]
  );

  const reset = useCallback(() => {
    runId.current += 1;
    setState({ phase: "idle" });
  }, []);

  return { reset, run, state };
}
