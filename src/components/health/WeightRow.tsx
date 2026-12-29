import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { formatNumber } from "../../utils/nutrition";
import { ChevronRight, Scale } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

/** The last weight, opens the weight page. */
export function WeightRow({ kg, onPress }: { kg: number | null; onPress: () => void }) {
  const tokens = useTokens();

  return (
    <PressableScale accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 rounded-md border border-line bg-surface px-3.5" onPress={onPress}>
      <IconTile icon={Scale} size={36} tone="plum" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">Gewicht</Text>
        <Text tone="muted" variant="bodyS">
          {kg === null ? "Noch kein Gewicht eingetragen" : `${formatNumber(kg, 1)} kg`}
        </Text>
      </View>
      <ChevronRight color={tokens.inkMuted} size={20} />
    </PressableScale>
  );
}
