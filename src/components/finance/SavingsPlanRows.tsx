import { View } from "react-native";
import { FinanceSavingsPlan } from "../../types";
import { savingsPlanLine } from "../../utils/financeDepot";
import { formatMoney } from "../../utils/money";
import { Text } from "../ui/Text";

/** The savings plans as Scalable runs them. Only shown, there is no way to change one here. */
export function SavingsPlanRows({ hidden, plans }: { hidden: boolean; plans: FinanceSavingsPlan[] }) {
  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface px-4">
      {plans.map((plan, index) => (
        <View className={`min-h-14 flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-line" : ""}`} key={plan.id}>
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} variant="h6">
              {plan.name}
            </Text>
            <Text numberOfLines={1} tone="muted" variant="bodyS">
              {savingsPlanLine(plan)}
            </Text>
          </View>
          <Text tabular variant="h6">
            {formatMoney(plan.amountCents, { hidden })}
          </Text>
        </View>
      ))}
    </View>
  );
}
