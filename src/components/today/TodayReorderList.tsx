import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { HomeWidgetId, homeWidgetLabels } from "../../utils/homeLayout";
import { ArrowDown, ArrowUp, RotateCcw } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type TodayReorderListProps = {
  onMove: (id: HomeWidgetId, direction: -1 | 1) => void;
  onReset: () => void;
  /** Visible widgets in their order. */
  order: HomeWidgetId[];
};

/**
 * Takes the place of the widgets while Heute is in reorder mode: one row per widget with up and down buttons.
 * A plain list is easier to sort than colored tiles of different sizes.
 */
export function TodayReorderList({ onMove, onReset, order }: TodayReorderListProps) {
  const tokens = useTokens();

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3 pl-1">
        <Text className="flex-1" tone="muted" variant="bodyS">
          Reihenfolge der Widgets unter den Todos
        </Text>
        <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1 active:opacity-70" hitSlop={10} onPress={onReset}>
          <RotateCcw color={tokens.accentText} size={14} />
          <Text tone="accent" variant="labelS">
            Zurücksetzen
          </Text>
        </Pressable>
      </View>
      <ListGroup>
        {order.map((id, index) => (
          <ListRow
            key={id}
            right={
              <View className="-my-2 flex-row">
                <IconButton accessibilityLabel={`${homeWidgetLabels[id]} nach oben`} disabled={index === 0} icon={ArrowUp} onPress={() => onMove(id, -1)} tone="plain" />
                <IconButton accessibilityLabel={`${homeWidgetLabels[id]} nach unten`} disabled={index === order.length - 1} icon={ArrowDown} onPress={() => onMove(id, 1)} tone="plain" />
              </View>
            }
            title={homeWidgetLabels[id]}
          />
        ))}
      </ListGroup>
    </View>
  );
}
