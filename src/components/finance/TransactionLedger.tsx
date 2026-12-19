import { View } from "react-native";
import { FinanceTransaction } from "../../types";
import { shortDay, transactionTitle } from "../../utils/financeView";
import { formatMoney } from "../../utils/money";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

type TransactionLedgerProps = {
  hidden: boolean;
  now: Date;
  onOpen: (transaction: FinanceTransaction) => void;
  transactions: FinanceTransaction[];
};

/** "Letzte Umsätze" of the overview: date, name and amount per line, no cards. Income is green. */
export function TransactionLedger({ hidden, now, onOpen, transactions }: TransactionLedgerProps) {
  return (
    <View>
      {transactions.map((transaction) => (
        <PressableScale
          accessibilityRole="button"
          className="flex-row items-baseline gap-3 border-b border-line py-3"
          key={transaction.id}
          onPress={() => onOpen(transaction)}
          pressedScale={0.99}
        >
          <Text className="w-14" tabular tone="muted" variant="bodyS">
            {shortDay(transaction.bookingDate, now)}
          </Text>
          <Text className="min-w-0 flex-1" numberOfLines={1} variant="body">
            {transactionTitle(transaction)}
          </Text>
          <View>
            <Text tabular tone={transaction.amountCents > 0 ? "success" : "ink"} variant="label">
              {formatMoney(transaction.amountCents, { hidden, signed: true })}
            </Text>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}
