import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Lock } from "../ui/icons";
import { Text } from "../ui/Text";

/** The promise of the module, shown at the bottom of the overview and in Verbindungen. */
export const READ_ONLY_TEXT = "Nur lesen. Überweisen und Handeln geht hier nicht.";

export function ReadOnlyLine() {
  const tokens = useTokens();

  return (
    <View className="flex-row items-center justify-center gap-1.5 pt-2">
      <Lock color={tokens.inkMuted} size={14} />
      <Text tone="muted" variant="bodyS">
        {READ_ONLY_TEXT}
      </Text>
    </View>
  );
}
