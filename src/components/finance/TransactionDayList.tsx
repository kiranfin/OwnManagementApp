import { View } from "react-native";
import { FinanceTransaction } from "../../types";
import { groupByDay, transactionInitial, transactionMeta, transactionTitle } from "../../utils/financeView";
import { formatMoney } from "../../utils/money";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

type TransactionDayListProps = { hidden: boolean; now: Date; onOpen: (transaction: FinanceTransaction) => void; transactions: FinanceTransaction[] };

/** Bookings grouped by day, each day in its own surface card: initial in a circle, name, how it was booked, amount. */
export function TransactionDayList({ hidden, now, onOpen, transactions }: TransactionDayListProps) {
  return (
    <View className="gap-4">
      {groupByDay(transactions, now).map((group) => (
        <View className="gap-1.5" key={group.key}>
          <View className="flex-row items-baseline justify-between px-1">
            <Text tone="muted" variant="labelS">
              {group.label}
            </Text>
            <Text tabular tone="muted" variant="bodyS">
              {formatMoney(group.sumCents, { hidden, signed: true })}
            </Text>
          </View>
          <View className="overflow-hidden rounded-md border border-line bg-surface px-3">
            {group.items.map((transaction, index) => (
              <PressableScale
                accessibilityRole="button"
                className={`min-h-16 flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-line" : ""}`}
                key={transaction.id}
                onPress={() => onOpen(transaction)}
                pressedScale={0.99}
              >
                <View className="size-10 items-center justify-center rounded-full bg-surface-sunken">
                  <Text tone="muted" variant="h6">
                    {transactionInitial(transaction)}
                  </Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} variant="h6">
                    {transactionTitle(transaction)}
                  </Text>
                  <Text numberOfLines={1} tone="muted" variant="bodyS">
                    {transaction.pending ? "Vorgemerkt" : transactionMeta(transaction)}
                  </Text>
                </View>
                <Text tabular tone={transaction.amountCents > 0 ? "success" : "ink"} variant="h6">
                  {formatMoney(transaction.amountCents, { hidden, signed: true })}
                </Text>
              </PressableScale>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
