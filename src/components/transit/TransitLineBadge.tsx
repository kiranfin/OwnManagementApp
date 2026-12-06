import { View } from "react-native";
import { Text } from "../ui/Text";
import { normalizeTransitLine } from "../../utils/transit";

/**
 * Line label on the official line color. Transit line colors are a documented exception to
 * the token rule (see DESIGN.md), so the fill is passed in; the text is always white.
 */
export function TransitLineBadge({ color, line }: { color: string; line: string }) {
  return (
    <View className={`h-6 min-w-10 items-center justify-center px-1.5 ${line.toUpperCase().startsWith("S") ? "rounded-full" : "rounded-xs"}`} style={{ backgroundColor: color }}>
      <Text adjustsFontSizeToFit className="text-white" numberOfLines={1} variant="caption">
        {normalizeTransitLine(line)}
      </Text>
    </View>
  );
}
