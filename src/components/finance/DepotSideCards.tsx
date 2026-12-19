import { View } from "react-native";
import { FinanceDepot } from "../../types";
import { monthlyPlanCents } from "../../utils/financeDepot";
import { formatMoney, formatMoneyShort } from "../../utils/money";
import { Text } from "../ui/Text";

function SideCard({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 gap-1 rounded-md border border-line bg-surface p-3.5">
      <Text tone="muted" variant="labelS">
        {label}
      </Text>
      <Text numberOfLines={1} tabular variant="h5">
        {value}
      </Text>
    </View>
  );
}

/** Two small cards under the chart: the settlement account and what the savings plans take every month. */
export function DepotSideCards({ depot, hidden }: { depot: FinanceDepot; hidden: boolean }) {
  const cash = depot.cash?.balanceCents ?? null;
  const plans = monthlyPlanCents(depot.savingsPlans);

  return (
    <View className="flex-row gap-3">
      <SideCard label="Verrechnungskonto" value={cash === null ? "Noch kein Stand" : formatMoney(cash, { hidden })} />
      <SideCard label="Sparpläne" value={depot.savingsPlans.length === 0 ? "Keine" : `${formatMoneyShort(plans, { hidden })} im Monat`} />
    </View>
  );
}
