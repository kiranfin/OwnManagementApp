import { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import { IconTile } from "../ui/ListGroup";
import { PressableScale } from "../ui/PressableScale";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { Module } from "./modules";

function ModuleTile({ module, onPress, width }: { module: Module; onPress?: () => void; width: number }) {
  const available = Boolean(onPress);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      className={`min-h-28 gap-2.5 rounded-md border border-line bg-surface p-3.5 ${available ? "" : "opacity-50"}`}
      disabled={!available}
      onPress={onPress}
      style={{ width }}
    >
      <View className="flex-row items-start justify-between">
        <IconTile icon={module.icon} size={40} tone={module.tone} />
        {!available ? <StatusPill label="Bald" /> : null}
      </View>
      <View>
        <Text numberOfLines={1} variant="h6">
          {module.label}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {module.desc}
        </Text>
      </View>
    </PressableScale>
  );
}

const COLUMNS = 2;
const GAP = 12;

/**
 * Two column grid of module tiles. Without `onOpen` the tiles are greyed out. Every tile gets exactly half of the measured
 * width, so a lone tile in the last row is not wider than the others (an empty flex spacer did not guarantee that).
 */
export function ModuleGrid({ items, onOpen }: { items: Module[]; onOpen?: (route: string) => void }) {
  const [width, setWidth] = useState(0);
  const tileWidth = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);

  return (
    <View className="flex-row flex-wrap gap-3" onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0
        ? items.map((module) => (
            <ModuleTile key={module.id} module={module} onPress={onOpen && module.route ? () => onOpen(module.route ?? "") : undefined} width={tileWidth} />
          ))
        : null}
    </View>
  );
}
