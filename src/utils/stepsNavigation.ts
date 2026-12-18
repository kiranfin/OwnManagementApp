import { shiftDay } from "./nutritionDay";
import { monthBounds } from "./steps";

export type StepsRange = "day" | "week" | "month";

/**
 * The day a swipe on the Schritte screen moves to: the day before or after, a week, or the neighbour month (its last day when
 * going back, its first when going forward). Null when that lies after today, there are no steps to show there.
 */
export function stepsSwipeTarget(day: string, range: StepsRange, direction: -1 | 1, today: string): string | null {
  let target: string;
  if (range === "day") target = shiftDay(day, direction);
  else if (range === "week") target = shiftDay(day, direction * 7);
  else {
    const { first, length } = monthBounds(day);
    target = direction === -1 ? shiftDay(first, -1) : shiftDay(first, length);
  }
  return target > today ? null : target;
}
