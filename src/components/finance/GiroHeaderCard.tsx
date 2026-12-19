import { View } from "react-native";
import { FinanceAccountDetail } from "../../types";
import { monthName, monthSentence, spentShare } from "../../utils/financeMonth";
import { standLine } from "../../utils/financeView";
import { HIDDEN_AMOUNT, formatMoney } from "../../utils/money";
import { CountUpText } from "../ui/CountUpText";
import { Text } from "../ui/Text";

type GiroHeaderCardProps = { detail: FinanceAccountDetail; hidden: boolean; now: Date };

/** The teal card on top of the account: balance, the month in one bar (income against spent) and what is left of it. */
export function GiroHeaderCard({ detail, hidden, now }: GiroHeaderCardProps) {
  const { account, month } = detail;
  const share = spentShare(month) ?? 0;

  return (
    <View className="gap-3 rounded-lg bg-tag-teal px-[18px] py-[18px]">
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="text-tag-teal-text" variant="labelS">
            Kontostand
          </Text>
          <Text className="text-tag-teal-text" variant="labelS">
            {standLine(account.balanceAt, now)}
          </Text>
        </View>
        {hidden || account.balanceCents === null ? (
          <Text className="text-tag-teal-text" tabular variant="h1">
            {account.balanceCents === null ? "Noch kein Stand" : HIDDEN_AMOUNT}
          </Text>
        ) : (
          <CountUpText className="text-tag-teal-text" format={(value) => formatMoney(Math.round(value))} value={account.balanceCents} variant="h1" />
        )}
      </View>
      <View className="gap-1.5">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="text-tag-teal-text" variant="labelS">
            {monthName(month.month)}
          </Text>
          <Text className="text-tag-teal-text" tabular variant="labelS">
            {`${formatMoney(month.incomeCents, { hidden, signed: true })} / ${formatMoney(month.spentCents, { hidden })}`}
          </Text>
        </View>
        <View accessibilityLabel={`${share} Prozent der Eingänge ausgegeben`} accessibilityRole="progressbar" className="h-2 overflow-hidden rounded-full bg-paper/40">
          <View className="h-2 rounded-full bg-tag-teal-text" style={{ width: `${share}%` }} />
        </View>
        <Text className="text-tag-teal-text" variant="bodyS">
          {monthSentence(month)}
        </Text>
      </View>
    </View>
  );
}
