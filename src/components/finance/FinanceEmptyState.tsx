import { View } from "react-native";
import { Button } from "../ui/Button";
import { Landmark } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { ReadOnlyLine } from "./ReadOnlyLine";

type FinanceEmptyStateProps = { onConnectBank: () => void; onConnectScalable: () => void };

/** First open: nothing connected yet. Both connections start from here. */
export function FinanceEmptyState({ onConnectBank, onConnectScalable }: FinanceEmptyStateProps) {
  return (
    <View className="items-center gap-5 px-2 pt-10">
      <IconTile icon={Landmark} size={40} tone="teal" />
      <View className="items-center gap-2">
        <Text variant="h3">Noch nichts verbunden</Text>
        <Text className="max-w-xs text-center" tone="muted" variant="body">
          Verbinde dein Girokonto und dein Depot, dann siehst du hier alles auf einen Blick.
        </Text>
      </View>
      <View className="w-full gap-3">
        <Button block onPress={onConnectBank}>
          Kreissparkasse verbinden
        </Button>
        <Button block onPress={onConnectScalable} variant="secondary">
          Scalable verbinden
        </Button>
      </View>
      <ReadOnlyLine />
    </View>
  );
}
