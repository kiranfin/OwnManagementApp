import { View } from "react-native";
import { waterSegments, WATER_SEGMENTS } from "../../utils/nutrition";

type WaterSegmentsProps = {
  goalMl: number;
  height?: number;
  /** Segments sit on a surface (Heute widget) or on a card. */
  ml: number;
};

/** Ten segments, filled by the share of the water goal. */
export function WaterSegments({ goalMl, height = 28, ml }: WaterSegmentsProps) {
  const filled = waterSegments(ml, goalMl);

  return (
    <View accessibilityLabel={`${filled} von ${WATER_SEGMENTS} Gläsern`} accessibilityRole="progressbar" className="flex-row gap-1">
      {Array.from({ length: WATER_SEGMENTS }, (_, index) => (
        <View className={`flex-1 rounded-md ${index < filled ? "bg-tag-blue-text" : "bg-tag-blue"}`} key={index} style={{ height }} />
      ))}
    </View>
  );
}
