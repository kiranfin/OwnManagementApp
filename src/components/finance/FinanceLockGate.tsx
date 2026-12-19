import { ReactNode } from "react";
import { selectFinanceLocked, useFinanceLockStore } from "../../store/financeLock.store";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { SafeArea } from "../ui/SafeArea";
import { FinanceUnlockScreen } from "./FinanceUnlockScreen";

/**
 * Wraps every Finanzen screen. While the PIN is on and not entered it shows the PIN page instead of the screen, so a deep
 * link, a notification tap or the Heute tile all end up there. Until the settings are read from the device nothing shows,
 * otherwise the module would flash open for a moment.
 */
export function FinanceLockGate({ children }: { children: ReactNode }) {
  const hydrated = useFinanceLockStore((state) => state.hydrated);
  const locked = useFinanceLockStore(selectFinanceLocked);

  if (!hydrated) {
    return (
      <SafeArea className="flex-1 items-center justify-center bg-paper">
        <LoadingIndicator />
      </SafeArea>
    );
  }

  return locked ? <FinanceUnlockScreen /> : children;
}
