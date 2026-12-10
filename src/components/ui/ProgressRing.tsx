import { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

type ProgressRingProps = {
  accessibilityLabel?: string;
  /** Content in the middle, e.g. the number and a caption. */
  children?: ReactNode;
  /** Fill color (a tag text color or the accent). */
  color: string;
  size: number;
  stroke: number;
  /** Track color: sunken on a surface, the surface on a tag colored widget. */
  trackColor: string;
  /** 0 to 1. */
  value: number;
};

/** Round progress with rounded ends, starting at the top. Used for the steps; the calorie ring keeps its own rules. */
export function ProgressRing({ accessibilityLabel, children, color, size, stroke, trackColor, value }: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.min(1, Math.max(0, value)) * circumference;
  const center = size / 2;

  return (
    <View accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityLabel ? "image" : undefined} className="items-center justify-center" style={{ height: size, width: size }}>
      <Svg height={size} width={size}>
        <Circle cx={center} cy={center} fill="none" r={radius} stroke={trackColor} strokeWidth={stroke} />
        {filled > 0 ? (
          <Circle
            cx={center}
            cy={center}
            fill="none"
            origin={`${center}, ${center}`}
            r={radius}
            rotation={-90}
            stroke={color}
            strokeDasharray={`${filled} ${circumference}`}
            strokeLinecap="round"
            strokeWidth={stroke}
          />
        ) : null}
      </Svg>
      {children ? <View className="absolute items-center">{children}</View> : null}
    </View>
  );
}
