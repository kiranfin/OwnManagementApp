import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { UniFeedStatus } from "../../types";
import { failingFor, uniSourceName } from "../../utils/uniFeeds";
import { AlertCircle } from "../ui/icons";
import { Text } from "../ui/Text";

/** Danger notice for a feed that has failed for a while: what it means for the user and what to do. */
export function UniFailingNotice({ feed, now }: { feed: UniFeedStatus; now?: Date }) {
  const tokens = useTokens();
  const duration = failingFor(feed, now);
  if (!duration) return null;

  return (
    <View className="flex-row gap-3 rounded-md bg-danger-soft p-3.5">
      <AlertCircle color={tokens.dangerText} size={20} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text tone="danger" variant="labelS">
          {uniSourceName(feed.source)} {duration === "gerade eben" ? "ist gerade nicht erreichbar" : `seit ${duration} nicht erreichbar`}
        </Text>
        <Text variant="bodyS">Neue Abgaben kommen gerade nicht an. Die bisherigen bleiben. Ist der Link zurückgesetzt, füge einen neuen ein.</Text>
      </View>
    </View>
  );
}
