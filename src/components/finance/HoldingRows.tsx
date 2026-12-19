import { View } from "react-native";
import { FinanceHolding } from "../../types";
import { holdingMeta } from "../../utils/financeDepot";
import { formatMoney, formatPercentBp } from "../../utils/money";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

const WEIGHT_BAR_HEIGHT = 4;

type HoldingRowsProps = { hidden: boolean; holdings: FinanceHolding[]; onOpen: (holding: FinanceHolding) => void };

/** The positions of the depot: name, quantity and share, value, change of today and a thin bar for the weight. */
export function HoldingRows({ hidden, holdings, onOpen }: HoldingRowsProps) {
  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface px-4">
      {holdings.map((holding, index) => (
        <PressableScale
          accessibilityRole="button"
          className={`min-h-[68px] justify-center gap-2 py-3 ${index > 0 ? "border-t border-line" : ""}`}
          key={holding.id}
          onPress={() => onOpen(holding)}
          pressedScale={0.99}
        >
          <View className="flex-row items-center gap-3">
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} variant="h6">
                {holding.name}
              </Text>
              <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
                {holdingMeta(holding)}
              </Text>
            </View>
            <View className="items-end">
              <Text tabular variant="h6">
                {holding.valueCents === null ? "Noch kein Wert" : formatMoney(holding.valueCents, { hidden })}
              </Text>
              {holding.dayChangeBp !== null && !hidden ? (
                <Text tabular tone={holding.dayChangeBp < 0 ? "danger" : "success"} variant="bodyS">
                  {formatPercentBp(holding.dayChangeBp, { signed: true })}
                </Text>
              ) : null}
            </View>
          </View>
          <View className="overflow-hidden rounded-full bg-surface-sunken" style={{ height: WEIGHT_BAR_HEIGHT }}>
            <View className="rounded-full bg-tag-teal-text" style={{ height: WEIGHT_BAR_HEIGHT, width: `${Math.min(100, holding.sharePercent)}%` }} />
          </View>
        </PressableScale>
      ))}
    </View>
  );
}
