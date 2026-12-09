import { Pressable, View } from "react-native";
import { IconTile } from "../ui/ListGroup";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { Module } from "./modules";

function ModuleTile({ module, onPress }: { module: Module; onPress?: () => void }) {
  const available = Boolean(onPress);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      className={`min-h-28 flex-1 gap-2.5 rounded-md border border-line bg-surface p-3.5 ${available ? "active:opacity-80" : "opacity-50"}`}
      disabled={!available}
      onPress={onPress}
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
    </Pressable>
  );
}

const COLUMNS = 2;

/** Splits the modules into rows of two. Percent widths in a wrapping row collapsed to one column, so rows are explicit. */
function toRows(items: Module[]): Module[][] {
  const rows: Module[][] = [];
  for (let index = 0; index < items.length; index += COLUMNS) {
    rows.push(items.slice(index, index + COLUMNS));
  }
  return rows;
}

/** Two column grid of module tiles. Without `onOpen` the tiles are greyed out. */
export function ModuleGrid({ items, onOpen }: { items: Module[]; onOpen?: (route: string) => void }) {
  return (
    <View className="gap-3">
      {toRows(items).map((row) => (
        <View className="flex-row gap-3" key={row[0].id}>
          {row.map((module) => (
            <ModuleTile
              key={module.id}
              module={module}
              onPress={onOpen && module.route ? () => onOpen(module.route ?? "") : undefined}
            />
          ))}
          {row.length < COLUMNS ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}
