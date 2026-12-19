import { useEffect, useState } from "react";
import { financeApi } from "../api/finance.api";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { useFinanceActions } from "./useFinanceActions";
import { useFinanceDialog } from "./useFinanceDialog";

/** "Jetzt abrufen": reads one connection right away. A bank may ask for the approval in its app, `challenge` is its text then. */
export function useConnectionSync() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const dialog = useFinanceDialog<void>();
  const { reload } = useFinanceActions();
  const [busyId, setBusyId] = useState<string | null>(null);
  const phase = dialog.state;

  useEffect(() => {
    if (phase.phase === "done") {
      setBusyId(null);
      reload();
    }
    if (phase.phase === "failed") {
      setBusyId(null);
      showAlert("Abruf hat nicht geklappt", phase.message);
    }
    // `reload` is a fresh function on every render, the effect follows the phase only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const sync = (connectionId: string) => {
    setBusyId(connectionId);
    void dialog.run(() => financeApi.syncConnection(token, connectionId));
  };

  return { busyId, challenge: phase.phase === "approval" ? phase.challenge : null, sync };
}
