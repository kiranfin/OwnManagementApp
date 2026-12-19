import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

/** Routes of the Finanzen module, registered in both the Heute and the Module stack. */
export type FinanceRoutes = {
  Finance: undefined;
  FinanceConnections: undefined;
  FinanceDepot: undefined;
  FinanceGiro: { accountId: string };
  /** Choose or change the PIN. Behind the lock gate too, "PIN vergessen" unlocks first and then lands here. */
  FinancePin: undefined;
};

export const useFinanceNavigation = () => useNavigation<NativeStackNavigationProp<FinanceRoutes>>();
