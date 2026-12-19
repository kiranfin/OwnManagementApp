import { View } from "react-native";
import { FinanceTransaction } from "../../types";
import { longDay, transactionInitial, transactionTitle } from "../../utils/financeView";
import { formatMoney } from "../../utils/money";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Text } from "../ui/Text";
import { DetailRow, DetailRows } from "./DetailRows";

type TransactionSheetProps = {
  /** Name of the account the booking belongs to, "Girokonto, DE89 **** 3000". */
  accountLabel: string;
  hidden: boolean;
  onClose: () => void;
  transaction: FinanceTransaction | null;
};

function rowsOf(transaction: FinanceTransaction, accountLabel: string): DetailRow[] {
  return [
    { label: "Buchungstag", value: longDay(transaction.bookingDate) },
    ...(transaction.valueDate ? [{ label: "Wertstellung", value: longDay(transaction.valueDate) }] : []),
    { label: "Konto", value: accountLabel },
    ...(transaction.pending ? [{ label: "Status", value: "Vorgemerkt" }] : [])
  ];
}

/** One booking in full: who, how much, when, and the purpose text exactly as the bank sent it. Keeps the last booking while it slides out. */
export function TransactionSheet({ accountLabel, hidden, onClose, transaction }: TransactionSheetProps) {
  return (
    <BottomSheet onClose={onClose} title="Umsatz" visible={transaction !== null}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        {transaction ? (
          <>
            <View className="flex-row items-center gap-3">
              <View className="size-12 items-center justify-center rounded-full bg-surface-sunken">
                <Text tone="muted" variant="h5">
                  {transactionInitial(transaction)}
                </Text>
              </View>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={2} variant="h5">
                  {transactionTitle(transaction)}
                </Text>
                {transaction.kind ? (
                  <Text tone="muted" variant="bodyS">
                    {transaction.kind}
                  </Text>
                ) : null}
              </View>
            </View>
            <Text tabular tone={transaction.amountCents > 0 ? "success" : "ink"} variant="h2">
              {formatMoney(transaction.amountCents, { hidden, signed: true })}
            </Text>
            <DetailRows rows={rowsOf(transaction, accountLabel)} />
            {transaction.purpose ? (
              <View className="gap-1.5">
                <Text tone="muted" variant="labelS">
                  Verwendungszweck
                </Text>
                <View className="rounded-sm bg-surface-sunken p-3">
                  <Text selectable variant="body">
                    {transaction.purpose}
                  </Text>
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
