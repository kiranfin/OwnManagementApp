import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { leaveInfo } from "../../utils/leaveTime";
import { Footprints } from "../ui/icons";
import { Text } from "../ui/Text";

type LeaveTimeRowProps = {
  /** ISO timestamp of the departure, realtime when known. */
  departure: string | null;
  /** Minutes to walk to the stop of the place, null when the place has none. */
  walkMinutes: number | null;
};

/** When to leave the house for a departure, from the walking time of the place. Renders nothing without one. */
export function LeaveTimeRow({ departure, walkMinutes }: LeaveTimeRowProps) {
  const tokens = useTokens();
  const info = leaveInfo(departure, walkMinutes);

  if (!info) return null;

  return (
    <View accessibilityLabel={`Losgehen um ${info.clock}, ${info.label}`} className="flex-row items-center gap-2 rounded-sm bg-surface-sunken px-3 py-2.5">
      <Footprints color={tokens.accentText} size={18} />
      <Text className="flex-1" variant="label">
        {`Losgehen um ${info.clock}`}
      </Text>
      <Text tone={info.label === "Bahn verpasst" ? "warning" : "accent"} variant="labelS">
        {info.label}
      </Text>
    </View>
  );
}
