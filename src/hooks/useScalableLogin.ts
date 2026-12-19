import { useCallback, useEffect, useRef, useState } from "react";
import { financeApi } from "../api/finance.api";
import { useAuthStore } from "../store/auth.store";
import { ScalableLoginStart, ScalablePortfolio } from "../types";

const POLL_MS = 3000;

export type ScalableLoginPhase =
  | { phase: "idle" }
  | { phase: "starting" }
  | { login: ScalableLoginStart; phase: "waiting" }
  | { connectionId: string; phase: "choose"; portfolios: ScalablePortfolio[] }
  | { message: string; phase: "failed" };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Das hat nicht geklappt.");

/**
 * The device login of Scalable: starts `sc login` on the server, which gives an address and a code, then asks every 3 seconds
 * until the person confirmed in the browser. The Scalable password is never typed in the app.
 */
export function useScalableLogin() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const [state, setState] = useState<ScalableLoginPhase>({ phase: "idle" });
  const runId = useRef(0);

  useEffect(() => {
    const current = runId;
    return () => {
      current.current += 1;
    };
  }, []);

  const start = useCallback(async () => {
    runId.current += 1;
    const id = runId.current;
    const cancelled = () => runId.current !== id;

    try {
      setState({ phase: "starting" });
      const login = await financeApi.startScalableLogin(token);
      setState({ login, phase: "waiting" });

      for (;;) {
        await sleep(POLL_MS);
        if (cancelled()) return;

        const answer = await financeApi.pollScalableLogin(token, login.loginId);
        if (cancelled()) return;
        if (answer.status === "done") return setState({ connectionId: answer.connectionId, phase: "choose", portfolios: answer.portfolios });
        if (answer.status === "failed") return setState({ message: answer.message, phase: "failed" });
        if (answer.status === "expired") return setState({ message: "Der Code ist abgelaufen. Bitte starte die Anmeldung noch einmal.", phase: "failed" });
      }
    } catch (error) {
      if (!cancelled()) setState({ message: messageOf(error), phase: "failed" });
    }
  }, [token]);

  const reset = useCallback(() => {
    runId.current += 1;
    setState({ phase: "idle" });
  }, []);

  return { reset, start, state };
}
