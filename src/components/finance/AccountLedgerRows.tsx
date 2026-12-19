import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { FinanceOverviewAccount } from "../../types";
import { accountMeta, accountName, accountSub } from "../../utils/financeView";
import { formatMoney } from "../../utils/money";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";
import { sliceDotStyle } from "./AllocationBar";

type AccountLedgerRowsProps = {
  accounts: FinanceOverviewAccount[];
  hidden: boolean;
  onOpen: (account: FinanceOverviewAccount) => void;
};

/** One quiet row per account under the bar: colored dot, name and institution, value, and the change of today or the share. */
export function AccountLedgerRows({ accounts, hidden, onOpen }: AccountLedgerRowsProps) {
  const tokens = useTokens();
  const colored = accounts.filter((account) => (account.balanceCents ?? 0) > 0);

  return (
    <View>
      {accounts.map((account) => {
        const sub = accountSub(account, hidden);
        const index = colored.indexOf(account);

        return (
          <PressableScale
            accessibilityRole="button"
            className="min-h-[60px] flex-row items-center gap-3 border-b border-line"
            key={account.id}
            onPress={() => onOpen(account)}
            pressedScale={0.99}
          >
            <View className="size-2.5 rounded-xs" style={sliceDotStyle(Math.max(index, 0), tokens.tagTealText)} />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} variant="h6">
                {accountName(account)}
              </Text>
              <Text numberOfLines={1} tone="muted" variant="bodyS">
                {accountMeta(account)}
              </Text>
            </View>
            <View className="items-end">
              <Text tabular variant="h6">
                {account.balanceCents === null ? "Noch kein Stand" : formatMoney(account.balanceCents, { hidden })}
              </Text>
              <Text tabular tone={sub.tone} variant="bodyS">
                {sub.text}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}
