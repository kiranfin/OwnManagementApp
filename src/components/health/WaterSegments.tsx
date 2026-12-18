import { useEffect, useRef } from "react";
import { View } from "react-native";
import { stagger } from "../../theme/motion";
import { waterSegments, WATER_SEGMENTS } from "../../utils/nutrition";
import { AnimatedFill } from "../ui/AnimatedFill";

type WaterSegmentsProps = {
  goalMl: number;
  height?: number;
  /** Segments sit on a surface (Heute widget) or on a card. */
  ml: number;
};

/** Ten segments, filled by the share of the water goal. A change fills or empties them one after the other, from the old level on. */
export function WaterSegments({ goalMl, height = 28, ml }: WaterSegmentsProps) {
  const filled = waterSegments(ml, goalMl);
  // The level of the last render: the cascade starts there, so adding a glass fills only the new segment.
  const previous = useRef(0);
  const from = previous.current;
  useEffect(() => {
    previous.current = filled;
  }, [filled]);

  return (
    <View accessibilityLabel={`${filled} von ${WATER_SEGMENTS} Gläsern`} accessibilityRole="progressbar" className="flex-row gap-1">
      {Array.from({ length: WATER_SEGMENTS }, (_, index) => (
        <View className="flex-1 overflow-hidden rounded-md bg-tag-blue" key={index} style={{ height }}>
          <AnimatedFill className="bg-tag-blue-text" delayMs={Math.abs(index - from) * stagger} value={index < filled ? 1 : 0} />
        </View>
      ))}
    </View>
  );
}
