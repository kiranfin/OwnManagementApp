/** Headroom above the goal line and the highest bar, so nothing touches the top edge. */
const BAR_HEADROOM = 1.15;
/** Share of the height kept free above and below a line chart. */
const LINE_PADDING = 0.12;

export type Bar = { height: number; value: number };

/** Heights of bars on a scale where the goal sits at a fixed place. Values under zero count as zero. */
export function scaleBars(values: number[], goal: number, height: number): { bars: Bar[]; goalY: number } {
  const top = Math.max(goal, ...values, 1) * BAR_HEADROOM;
  return {
    bars: values.map((value) => ({ height: (Math.max(0, value) / top) * height, value })),
    goalY: height - (goal / top) * height
  };
}

/** Points of a line chart. `x` follows the position in time (`positions`, e.g. day numbers), `y` the value. */
export function scaleLine(positions: number[], values: number[], width: number, height: number): { x: number; y: number }[] {
  if (values.length === 0) return [];
  const minPosition = Math.min(...positions);
  const spanPosition = Math.max(...positions) - minPosition || 1;
  const min = Math.min(...values);
  const spanValue = Math.max(...values) - min;
  const pad = height * LINE_PADDING;
  return values.map((value, index) => ({
    x: positions.length === 1 ? width / 2 : ((positions[index] - minPosition) / spanPosition) * width,
    // Equal values sit in the middle instead of on the bottom edge.
    y: spanValue === 0 ? height / 2 : height - pad - ((value - min) / spanValue) * (height - pad * 2)
  }));
}
