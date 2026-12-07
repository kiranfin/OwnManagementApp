import { View } from "react-native";
import { Text } from "../ui/Text";
import { normalizeTransitLine } from "../../utils/transit";

/**
 * Line label on the official line color. Transit line colors are a documented exception to
 * the token rule (see DESIGN.md), so the fill is passed in; the text is always white. `small` is for dense places like the Heute widget.
 */
export function TransitLineBadge({ color, line, small }: { color: string; line: string; small?: boolean }) {
  return (
    <View
      className={`items-center justify-center ${small ? "h-5 min-w-8 px-1" : "h-6 min-w-10 px-1.5"} ${line.toUpperCase().startsWith("S") ? "rounded-full" : "rounded-xs"}`}
      style={{ backgroundColor: color }}
    >
      <Text adjustsFontSizeToFit className={small ? "text-[11px] leading-4 text-white" : "text-white"} numberOfLines={1} variant="caption">
        {normalizeTransitLine(line)}
      </Text>
    </View>
  );
}
