import Svg, { Path } from "react-native-svg";

const STROKE_WIDTH = 2;

/**
 * Tooth, drawn in the lucide style (24 grid, 2px round stroke) because lucide has no such icon.
 * Takes the same `color` and `size` as a lucide icon, so it fits every place that takes an `IconComponent`.
 */
export function ToothIcon({ color = "currentColor", size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg fill="none" height={size} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={STROKE_WIDTH} viewBox="0 0 24 24" width={size}>
      <Path d="M12 5.6c-1.4-1.1-2.9-2-4.6-2C4.9 3.6 3.5 5.6 3.5 8.2c0 2.2 1 3.6 1.5 5.4.6 2.3.7 6.9 2.6 6.9 1.8 0 1.6-5.4 4.4-5.4s2.6 5.4 4.4 5.4c1.9 0 2-4.6 2.6-6.9.5-1.8 1.5-3.2 1.5-5.4 0-2.6-1.4-4.6-3.9-4.6-1.7 0-3.2.9-4.6 2Z" />
    </Svg>
  );
}
