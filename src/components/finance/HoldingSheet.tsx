import { View } from "react-native";
import { FinanceHolding, FinanceSavingsPlan } from "../../types";
import { intervalText } from "../../utils/financeDepot";
import { formatMoney, formatPercentBp, formatQuantity, formatShare } from "../../utils/money";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Text } from "../ui/Text";
import { DetailRow, DetailRows } from "./DetailRows";

type HoldingSheetProps = {
  hidden: boolean;
  holding: FinanceHolding | null;
  onClose: () => void;
  plan: FinanceSavingsPlan | null;
};

function rowsOf(holding: FinanceHolding, plan: FinanceSavingsPlan | null, hidden: boolean): DetailRow[] {
  const quantity = Number(holding.quantity);
  const perPiece = holding.costCents !== null && quantity > 0 ? Math.round(holding.costCents / quantity) : null;

  return [
    { label: "Stück", value: formatQuantity(holding.quantity) },
    ...(perPiece === null ? [] : [{ label: "Einstand je Stück", value: formatMoney(perPiece, { hidden }) }]),
    ...(holding.gain ? [{ label: "Gewinn", value: hidden ? "••••" : `${formatMoney(holding.gain.cents, { signed: true })}, ${formatPercentBp(holding.gain.bp, { signed: true })}` }] : []),
    { label: "Anteil am Depot", value: formatShare(holding.sharePercent) },
    ...(plan ? [{ label: "Sparplan", value: `${formatMoney(plan.amountCents, { hidden })} ${intervalText(plan.interval).toLowerCase()}` }] : [])
  ];
}

/** One position of the depot: value, change of today and the numbers behind it. Read only, there is nothing to buy or sell here. */
export function HoldingSheet({ hidden, holding, onClose, plan }: HoldingSheetProps) {
  return (
    <BottomSheet onClose={onClose} title="Position" visible={holding !== null}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        {holding ? (
          <>
            <View className="gap-1">
              <Text tone="muted" variant="caption">
                {holding.isin}
              </Text>
              <Text variant="h4">{holding.name}</Text>
            </View>
            <View className="flex-row items-baseline gap-3">
              <Text tabular variant="h2">
                {holding.valueCents === null ? "Noch kein Wert" : formatMoney(holding.valueCents, { hidden })}
              </Text>
              {holding.dayChangeBp === null || hidden ? null : (
                <Text tabular tone={holding.dayChangeBp < 0 ? "danger" : "success"} variant="label">
                  {`${formatPercentBp(holding.dayChangeBp, { signed: true })} heute`}
                </Text>
              )}
            </View>
            <DetailRows rows={rowsOf(holding, plan, hidden)} />
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
