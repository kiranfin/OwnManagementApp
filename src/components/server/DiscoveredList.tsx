import { View } from "react-native";
import { DiscoveredService } from "../../types";
import { discoveredMeta } from "../../utils/serviceText";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

type DiscoveredListProps = {
  /** Keys of the finds that are being added right now, their buttons wait. */
  busyKeys?: ReadonlySet<string>;
  items: DiscoveredService[];
  onAdopt: (item: DiscoveredService) => void;
  onDismiss: (item: DiscoveredService) => void;
};

/** "Neu gefunden": services the agent found that are not a backend yet. Nothing is rendered without finds. */
export function DiscoveredList({ busyKeys, items, onAdopt, onDismiss }: DiscoveredListProps) {
  if (!items.length) return null;

  return (
    <View className="gap-2.5">
      <View className="gap-0.5">
        <SectionTitle>Neu gefunden</SectionTitle>
        <Text className="mx-1" tone="muted" variant="bodyS">
          Der Agent hat Dienste entdeckt, die noch nicht geprüft werden.
        </Text>
      </View>
      <View className="rounded-md bg-accent-soft px-3.5">
        {items.map((item, index) => (
          <View className="relative" key={item.key}>
            {index > 0 ? <View className="absolute inset-x-0 top-0 h-px bg-accent opacity-20" /> : null}
            <View className="flex-row items-center gap-2 py-3">
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} variant="h6">
                  {item.name}
                </Text>
                <Text numberOfLines={2} tone="muted" variant="bodyS">
                  {discoveredMeta(item)}
                </Text>
              </View>
              <Button disabled={busyKeys?.has(item.key)} onPress={() => onDismiss(item)} size="sm" variant="ghost">
                Ignorieren
              </Button>
              <Button loading={busyKeys?.has(item.key)} onPress={() => onAdopt(item)} size="sm" variant="secondary">
                Hinzufügen
              </Button>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
