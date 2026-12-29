import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { WifiOff } from "../ui/icons";
import { Text } from "../ui/Text";

/** Says that changes wait on the device while there is no connection. */
export function OfflineBanner({ pending }: { pending: number }) {
  const tokens = useTokens();
  const text = pending > 0 ? `Offline. ${pending} ${pending === 1 ? "Eintrag wird" : "Einträge werden"} gesendet, sobald du wieder online bist.` : "Offline. Änderungen werden gesendet, sobald du wieder online bist.";

  return (
    <View accessibilityRole="alert" className="flex-row items-center gap-3 rounded-md bg-warning-soft p-3">
      <WifiOff color={tokens.warningText} size={18} />
      <Text className="min-w-0 flex-1" tone="warning" variant="bodyS">
        {text}
      </Text>
    </View>
  );
}
