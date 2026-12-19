import { View } from "react-native";
import { useFinanceOverview } from "../../hooks/useFinance";
import { selectFinanceLocked, useFinanceLockStore } from "../../store/financeLock.store";
import { useFinancePrivacyStore } from "../../store/financePrivacy.store";
import { useTokens } from "../../theme/useTokens";
import { financeTile } from "../../utils/financeWidget";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Landmark, Lock } from "../ui/icons";
import { Text } from "../ui/Text";

const TONE = "teal";

type TodayFinanceWidgetProps = { onOpen: () => void; onOpenConnections: () => void };

/**
 * Finanzen tile on Heute, half width: total in whole euros and the change of today. Amounts are dots while the eye of
 * Finanzen is on or the PIN lock is on and not entered, then a tap opens the PIN page. Hidden without a connection.
 */
export function TodayFinanceWidget({ onOpen, onOpenConnections }: TodayFinanceWidgetProps) {
  const tokens = useTokens();
  const overview = useFinanceOverview();
  const eyeHidden = useFinancePrivacyStore((state) => state.hidden);
  const locked = useFinanceLockStore(selectFinanceLocked);

  if (!overview.data?.connections.length) return null;

  const tile = financeTile(overview.data, eyeHidden || locked, new Date());

  return (
    <TodayWidget
      accessibilityLabel={locked ? "Finanzen, gesperrt. Antippen zum Entsperren" : `Finanzen, ${tile.total}${tile.caption ? `, ${tile.caption}` : ""}`}
      onPress={tile.notice && !locked ? onOpenConnections : onOpen}
      size="half"
      tone={TONE}
    >
      <TodayWidgetHeader icon={Landmark} right={locked ? <Lock color={tokens.tagTealText} size={14} /> : undefined} title="Finanzen" tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} tabular variant="h3">
          {tile.total}
        </Text>
        {tile.caption ? (
          <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="bodyS">
            {tile.caption}
          </Text>
        ) : null}
      </View>
      {tile.notice && !locked ? (
        <Text numberOfLines={2} tone="warning" variant="caption">
          {tile.notice}
        </Text>
      ) : null}
    </TodayWidget>
  );
}
