import { View } from "react-native";
import { formatLiters, share } from "../../utils/nutrition";
import { Text } from "../ui/Text";

const GLASS_HEIGHT = 168;
const GLASS_WIDTH = 120;

type WaterGlassProps = { goalMl: number; ml: number };

/** A glass that fills up with the share of the water goal, with the amount in the middle. */
export function WaterGlass({ goalMl, ml }: WaterGlassProps) {
  const filled = Math.min(1, share(ml, goalMl));

  return (
    <View accessibilityLabel={`${formatLiters(ml)} von ${formatLiters(goalMl)}`} accessibilityRole="progressbar" className="items-center gap-2">
      <View className="justify-end overflow-hidden rounded-b-xl rounded-t-md border-2 border-tag-blue-text bg-tag-blue" style={{ height: GLASS_HEIGHT, width: GLASS_WIDTH }}>
        <View className="bg-tag-blue-text opacity-30" style={{ height: GLASS_HEIGHT * filled }} />
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-tag-blue-text" tabular variant="h3">
            {formatLiters(ml)}
          </Text>
        </View>
      </View>
      <Text tabular tone="muted" variant="bodyS">{`von ${formatLiters(goalMl)}`}</Text>
    </View>
  );
}
