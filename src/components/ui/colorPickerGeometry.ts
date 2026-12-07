/** Pure geometry of the `ColorPicker`: a hue ring with a saturation and brightness square inside. */

export type PickerLayout = {
  center: number;
  /** Radius of the ring's center line. */
  ringRadius: number;
  /** Radius where the ring's inner edge sits. */
  innerRadius: number;
  size: number;
  squareLeft: number;
  squareSide: number;
  squareTop: number;
  thickness: number;
};

export type PickerZone = "ring" | "square";

/** Gap between the ring and the corners of the square. */
const SQUARE_GAP = 8;
/** Extra reach around the square so a thumb at its edge is easy to grab. */
const SQUARE_SLOP = 6;

export function pickerLayout(size: number, thickness: number): PickerLayout {
  const center = size / 2;
  const innerRadius = center - thickness;
  const squareSide = ((innerRadius - SQUARE_GAP) * 2) / Math.SQRT2;
  return {
    center,
    innerRadius,
    ringRadius: center - thickness / 2,
    size,
    squareLeft: center - squareSide / 2,
    squareSide,
    squareTop: center - squareSide / 2,
    thickness
  };
}

/** Point on a circle, with 0 degrees at the top and angles growing clockwise. */
export function polar(center: number, radius: number, degrees: number) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return { x: center + radius * Math.cos(radians), y: center + radius * Math.sin(radians) };
}

/** SVG path of a clockwise arc, drawn with a stroke as wide as the ring. */
export function arcPath(center: number, radius: number, from: number, to: number) {
  const start = polar(center, radius, from);
  const end = polar(center, radius, to);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

/** Which part a touch starts in: the ring, the square, or neither (the gap between them and outside). */
export function zoneAt(layout: PickerLayout, x: number, y: number): PickerZone | null {
  const dx = x - layout.center;
  const dy = y - layout.center;
  const distance = Math.hypot(dx, dy);
  if (distance >= layout.innerRadius && distance <= layout.center) return "ring";
  const reach = layout.squareSide / 2 + SQUARE_SLOP;
  return Math.abs(dx) <= reach && Math.abs(dy) <= reach ? "square" : null;
}

/** Hue in degrees (whole numbers, 0 to 359) for a point around the ring. */
export function hueAt(layout: PickerLayout, x: number, y: number): number {
  const degrees = (Math.atan2(y - layout.center, x - layout.center) * 180) / Math.PI + 90;
  return Math.round((degrees + 360) % 360) % 360;
}

/** Saturation (left to right) and value (bottom to top) for a point, clamped to the square. */
export function squareAt(layout: PickerLayout, x: number, y: number) {
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  return {
    saturation: clamp((x - layout.squareLeft) / layout.squareSide),
    value: 1 - clamp((y - layout.squareTop) / layout.squareSide)
  };
}
