import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ArrowDown, ArrowUp, RotateCcw } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import { Module } from "./modules";

type ModuleEditListProps = {
  hidden: string[];
  onMove: (id: string, direction: -1 | 1) => void;
  onReset: () => void;
  onToggleHidden: (id: string) => void;
  /** Modules in their saved order, hidden ones included. */
  items: Module[];
};

/**
 * Takes the place of the tile grid while the Module page is in edit mode: one row per module with up and down
 * buttons and a switch to show or hide it. A plain list is easier to sort than a two column grid.
 */
export function ModuleEditList({ hidden, items, onMove, onReset, onToggleHidden }: ModuleEditListProps) {
  const tokens = useTokens();

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3 pl-1">
        <Text className="flex-1" tone="muted" variant="bodyS">
          Reihenfolge ändern und Module ausblenden
        </Text>
        <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1 active:opacity-70" hitSlop={10} onPress={onReset}>
          <RotateCcw color={tokens.accentText} size={14} />
          <Text tone="accent" variant="labelS">
            Zurücksetzen
          </Text>
        </Pressable>
      </View>
      <ListGroup>
        {items.map((module, index) => {
          const isHidden = hidden.includes(module.id);
          return (
            <ListRow
              dimmed={isHidden}
              icon={module.icon}
              iconTone={module.tone}
              key={module.id}
              right={
                <View className="-my-2 flex-row items-center">
                  <IconButton accessibilityLabel={`${module.label} nach oben`} disabled={index === 0} icon={ArrowUp} onPress={() => onMove(module.id, -1)} tone="plain" />
                  <IconButton accessibilityLabel={`${module.label} nach unten`} disabled={index === items.length - 1} icon={ArrowDown} onPress={() => onMove(module.id, 1)} tone="plain" />
                  <Switch accessibilityLabel={`${module.label} anzeigen`} onChange={() => onToggleHidden(module.id)} value={!isHidden} />
                </View>
              }
              title={module.label}
            />
          );
        })}
      </ListGroup>
    </View>
  );
}
