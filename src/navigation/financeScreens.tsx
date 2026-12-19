import { ComponentType } from "react";
import { FinanceLockGate } from "../components/finance/FinanceLockGate";
import { FinanceConnectionsScreen } from "../screens/finance/FinanceConnectionsScreen";
import { FinanceDepotScreen } from "../screens/finance/FinanceDepotScreen";
import { FinanceGiroScreen } from "../screens/finance/FinanceGiroScreen";
import { FinancePinScreen } from "../screens/finance/FinancePinScreen";
import { FinanceScreen } from "../screens/finance/FinanceScreen";
import { FinanceRoutes } from "./financeRoutes";

/** Puts a screen behind the PIN of Finanzen, so a link, a notification or the Heute tile cannot get past it. */
function locked(Screen: ComponentType): ComponentType {
  function LockedFinanceScreen() {
    return (
      <FinanceLockGate>
        <Screen />
      </FinanceLockGate>
    );
  }

  return LockedFinanceScreen;
}

/** The PIN screen alone, Einstellungen registers it in its own stack. */
export const LockedFinancePinScreen = locked(FinancePinScreen);

/** The Finanzen screens in registration order. Both the Heute and the Module stack register all of them. */
export const financeScreens: { component: ComponentType; name: keyof FinanceRoutes }[] = [
  { component: locked(FinanceScreen), name: "Finance" },
  { component: locked(FinanceGiroScreen), name: "FinanceGiro" },
  { component: locked(FinanceDepotScreen), name: "FinanceDepot" },
  { component: locked(FinanceConnectionsScreen), name: "FinanceConnections" },
  { component: LockedFinancePinScreen, name: "FinancePin" }
];
