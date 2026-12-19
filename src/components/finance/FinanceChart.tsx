import { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import Svg, { Polygon, Polyline } from "react-native-svg";
import { FinancePoint } from "../../types";
import { scaleLine } from "../../utils/chartGeometry";

const DAY_MS = 86_400_000;
const LINE_WIDTH = 2.2;
const AREA_OPACITY = 0.14;

type FinanceChartProps = {
  accessibilityLabel: string;
  /** Line and area color, a token value. */
  color: string;
  height: number;
  points: FinancePoint[];
};

/** A line over time with a faint area under it. Days sit at their real distance, so a missing week shows as a gap in the slope. */
export function FinanceChart({ accessibilityLabel, color, height, points }: FinanceChartProps) {
  const [width, setWidth] = useState(0);
  const positions = points.map((point) => Math.round(Date.parse(`${point.day}T00:00:00Z`) / DAY_MS));
  const line = scaleLine(positions, points.map((point) => point.totalCents), width, height);
  const path = line.map((point) => `${point.x},${point.y}`).join(" ");
  const first = line[0];
  const last = line[line.length - 1];

  return (
    <View accessibilityLabel={accessibilityLabel} accessibilityRole="image" onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && line.length > 1 ? (
        <Svg height={height} width={width}>
          <Polygon fill={color} opacity={AREA_OPACITY} points={`${first.x},${height} ${path} ${last.x},${height}`} />
          <Polyline fill="none" points={path} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={LINE_WIDTH} />
        </Svg>
      ) : null}
    </View>
  );
}
