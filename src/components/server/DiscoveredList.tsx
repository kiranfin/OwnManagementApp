import { View } from "react-native";
import { DiscoveredService } from "../../types";
import { Text } from "../ui/Text";
import { Button } from "../ui/Button";
import { SectionTitle } from "../ui/Typography";

export function discoveredMeta(item: DiscoveredService) {
  const origin = item.via === "docker" ? `Docker, ${item.command ?? "Container"}` : item.command ?? "Prozess unbekannt";
  const health = item.healthPath ? `${item.healthPath} antwortet ${item.statusCode ?? 200}` : "Keine Health-Route gefunden";
  return `Port ${item.port}, ${origin}, ${health}`;
}

type DiscoveredListProps = {
  items: DiscoveredService[];
  onAdopt: (item: DiscoveredService) => void;
  onDismiss: (item: DiscoveredService) => void;
  serverName: string;
};

/** "Neu erkannt auf <server>": ports the agent found that are not a backend yet. */
export function DiscoveredList({ items, onAdopt, onDismiss, serverName }: DiscoveredListProps) {
  return (
    <View className="gap-2.5">
      <SectionTitle>{`Neu erkannt auf ${serverName}`}</SectionTitle>
      <View className="rounded-md border border-line bg-surface px-3.5">
        {items.length ? (
          items.map((item, index) => (
            <View className={`flex-row items-center gap-2.5 py-3 ${index > 0 ? "border-t border-line" : ""}`} key={item.key}>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} variant="h6">
                  {item.name}
                </Text>
                <Text numberOfLines={2} tone="muted" variant="bodyS">
                  {discoveredMeta(item)}
                </Text>
              </View>
              <Button onPress={() => onDismiss(item)} size="sm" variant="ghost">
                Ignorieren
              </Button>
              <Button onPress={() => onAdopt(item)} size="sm" variant="secondary">
                Hinzufügen
              </Button>
            </View>
          ))
        ) : (
          <Text className="py-3.5" tone="muted" variant="bodyS">
            Nichts Neues erkannt. Der Agent sucht alle 2 Minuten.
          </Text>
        )}
      </View>
    </View>
  );
}
