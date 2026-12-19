import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { FinanceRange, FinanceRangeView } from "../../types";
import { RANGE_OPTIONS, rangeDeltaText } from "../../utils/financeView";
import { HIDDEN_AMOUNT, formatMoney } from "../../utils/money";
import { CountUpText } from "../ui/CountUpText";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { FinanceChart } from "./FinanceChart";

const CHART_HEIGHT = 84;

type FinanceHeroProps = {
  hidden: boolean;
  onRangeChange: (range: FinanceRange) => void;
  range: FinanceRange;
  rangeView: FinanceRangeView;
  totalCents: number;
};

/** The teal box on top of Finanzen: total wealth, how it moved in the chosen range, the chart and the range switch. */
export function FinanceHero({ hidden, onRangeChange, range, rangeView, totalCents }: FinanceHeroProps) {
  const tokens = useTokens();
  const delta = rangeDeltaText(rangeView, range, hidden);

  return (
    <View className="gap-1 rounded-lg bg-tag-teal px-[18px] pb-3.5 pt-[18px]">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-tag-teal-text" variant="labelS">
          Gesamtvermögen
        </Text>
        <Text className="text-tag-teal-text" tabular variant="labelS">
          {delta}
        </Text>
      </View>
      {hidden ? (
        <Text accessibilityLabel="Betrag verborgen" className="text-tag-teal-text" tabular variant="h1">
          {HIDDEN_AMOUNT}
        </Text>
      ) : (
        <CountUpText className="text-tag-teal-text" format={(value) => formatMoney(Math.round(value))} value={totalCents} variant="h1" />
      )}
      <View className="mt-2">
        <FinanceChart accessibilityLabel="Verlauf des Gesamtvermögens" color={tokens.tagTealText} height={CHART_HEIGHT} points={rangeView.points} />
      </View>
      <View className="mt-2">
        <Segmented dense onChange={onRangeChange} options={RANGE_OPTIONS} value={range} />
      </View>
    </View>
  );
}
