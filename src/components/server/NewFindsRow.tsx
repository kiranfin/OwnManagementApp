import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { DiscoveredService, ServerView } from "../../types";
import { findsSentence } from "../../utils/server";
import { ChevronRight, Search } from "../ui/icons";
import { Text } from "../ui/Text";
import { PressableScale } from "../ui/PressableScale";

type NewFindsRowProps = {
  finds: { server: ServerView; items: DiscoveredService[] }[];
  onOpen: (server: ServerView) => void;
};

/** A slim line on the overview, only when some server has finds: "2 neue Dienste auf kiranfin-2", "Ansehen". */
export function NewFindsRow({ finds, onOpen }: NewFindsRowProps) {
  const tokens = useTokens();
  if (!finds.length) return null;

  return (
    <View className="gap-2">
      {finds.map(({ items, server }) => (
        <PressableScale
          accessibilityLabel={`${findsSentence(items.length, server.name)}, ansehen`}
          accessibilityRole="button"
          className="min-h-12 flex-row items-center gap-2.5 rounded-md bg-accent-soft px-3.5 py-2.5"
          key={server.id}
          onPress={() => onOpen(server)}
        >
          <Search color={tokens.accentText} size={18} />
          <Text className="flex-1" numberOfLines={1} variant="labelS">
            {findsSentence(items.length, server.name)}
          </Text>
          <Text tone="accent" variant="labelS">
            Ansehen
          </Text>
          <ChevronRight color={tokens.accentText} size={16} />
        </PressableScale>
      ))}
    </View>
  );
}
