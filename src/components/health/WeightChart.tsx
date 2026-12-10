import { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { scaleLine } from "../../utils/chartGeometry";
import { TrendPoint } from "../../utils/weightTrend";
import { parseIsoDate } from "../../utils/todoDates";

const CHART_HEIGHT = 160;
const DAY_MS = 86_400_000;
const DOT_RADIUS = 3;

/** Weights as dots and the smoothed trend as a line, with the target weight as a dashed line when it is in range. */
export function WeightChart({ line, targetKg }: { line: TrendPoint[]; targetKg: number | null }) {
  const tokens = useTokens();
  const [width, setWidth] = useState(0);
  const positions = line.map((point) => Math.round((parseIsoDate(point.day)?.getTime() ?? 0) / DAY_MS));
  const values = [...line.map((point) => point.kg), ...line.map((point) => point.trend), ...(targetKg === null ? [] : [targetKg])];
  const all = scaleLine([...positions, ...positions, ...(targetKg === null ? [] : [positions[0] ?? 0])], values, width, CHART_HEIGHT);
  const dots = all.slice(0, line.length);
  const trend = all.slice(line.length, line.length * 2);
  const target = targetKg === null ? null : all[all.length - 1].y;

  return (
    <View accessibilityLabel="Gewichtsverlauf" accessibilityRole="image" onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      <Svg height={CHART_HEIGHT} width={width}>
        {target === null ? null : <Line stroke={tokens.inkMuted} strokeDasharray="4 4" strokeWidth={1} x1={0} x2={width} y1={target} y2={target} />}
        <Polyline fill="none" points={trend.map((point) => `${point.x},${point.y}`).join(" ")} stroke={tokens.tagPlumText} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} />
        {dots.map((point, index) => (
          <Circle cx={point.x} cy={point.y} fill={tokens.tagPlumText} key={line[index].day} opacity={0.35} r={DOT_RADIUS} />
        ))}
      </Svg>
    </View>
  );
}
