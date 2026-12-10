import Svg, { Circle, Path } from "react-native-svg";

const STROKE_WIDTH = 2;

/**
 * Table tennis paddle with ball, drawn in the lucide style (24 grid, 2px round stroke) because lucide has no such icon.
 * Takes the same `color` and `size` as a lucide icon, so it fits every place that takes an `IconComponent`.
 */
export function PaddleIcon({ color = "currentColor", size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg fill="none" height={size} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={STROKE_WIDTH} viewBox="0 0 24 24" width={size}>
      <Circle cx={9.5} cy={9.5} r={6.5} />
      <Path d="m14.2 14.2 5.8 5.8" />
      <Circle cx={19} cy={5} r={1.6} />
    </Svg>
  );
}
