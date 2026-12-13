import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Button } from "../ui/Button";
import { ExternalLink } from "../ui/icons";
import { Text } from "../ui/Text";

/** Points at the ILIAS objects that wait for a course. Only shown while there are some. */
export function UniOpenBanner({ count, onAssign }: { count: number; onAssign: () => void }) {
  const tokens = useTokens();

  return (
    <View className="flex-row items-center gap-3 rounded-md bg-accent-soft py-3 pl-3.5 pr-2">
      <ExternalLink color={tokens.accentText} size={20} />
      <Text className="flex-1" tone="accent" variant="labelS">
        {count === 1 ? "1 ILIAS Eintrag ohne Fach" : `${count} ILIAS Einträge ohne Fach`}
      </Text>
      <Button onPress={onAssign} size="sm">
        Zuordnen
      </Button>
    </View>
  );
}
