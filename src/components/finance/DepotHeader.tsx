import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { FinanceDepot, FinanceRange } from "../../types";
import { RANGE_OPTIONS, gainText, rangeDeltaText } from "../../utils/financeView";
import { HIDDEN_AMOUNT, formatMoney, formatPercentBp } from "../../utils/money";
import { CountUpText } from "../ui/CountUpText";
import { Segmented } from "../ui/Segmented";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { FinanceChart } from "./FinanceChart";

const CHART_HEIGHT = 120;

type DepotHeaderProps = { depot: FinanceDepot; hidden: boolean; onRangeChange: (range: FinanceRange) => void; range: FinanceRange };

/** Value of the depot, how it moved today and in the chosen range, and the chart with its range switch. */
export function DepotHeader({ depot, hidden, onRangeChange, range }: DepotHeaderProps) {
  const tokens = useTokens();
  const value = depot.account.balanceCents;
  const delta = rangeDeltaText(depot.chart, range, hidden);

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text tone="muted" variant="labelS">
          Depotwert
        </Text>
        {value === null || hidden ? (
          <Text tabular variant="h1">
            {value === null ? "Noch kein Wert" : HIDDEN_AMOUNT}
          </Text>
        ) : (
          <CountUpText format={(shown) => formatMoney(Math.round(shown))} value={value} variant="h1" />
        )}
        <View className="flex-row flex-wrap gap-2">
          {depot.dayChange && !hidden ? (
            <Tag label={`${formatMoney(depot.dayChange.cents, { signed: true })}, ${formatPercentBp(depot.dayChange.bp, { signed: true })} heute`} tone={depot.dayChange.bp < 0 ? "red" : "green"} />
          ) : null}
          {delta ? <Tag label={delta} tone="teal" /> : null}
          {depot.gain ? <Tag label={`Gesamt ${gainText(depot.gain, hidden)}`} /> : null}
        </View>
      </View>
      <FinanceChart accessibilityLabel="Verlauf des Depotwerts" color={tokens.tagTealText} height={CHART_HEIGHT} points={depot.chart.points} />
      <Segmented dense onChange={onRangeChange} options={RANGE_OPTIONS} value={range} />
    </View>
  );
}
