import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Button } from "../ui/Button";
import { Link } from "../ui/icons";
import { Text } from "../ui/Text";

/** How many subjects still wait for a course. `onLink` leads to the screen that does it, without it only the count shows. */
export function LectureLinkBanner({ count, onLink }: { count: number; onLink?: () => void }) {
  const tokens = useTokens();

  return (
    <View className="min-h-12 flex-row items-center gap-2.5 rounded-md bg-warning-soft px-4 py-2">
      <Link color={tokens.warningText} size={18} />
      <Text className="flex-1" tone="warning" variant="labelS">
        {count === 1 ? "1 Fach ist noch nicht verknüpft" : `${count} Fächer sind noch nicht verknüpft`}
      </Text>
      {onLink ? (
        <Button onPress={onLink} size="sm">
          Verknüpfen
        </Button>
      ) : null}
    </View>
  );
}
