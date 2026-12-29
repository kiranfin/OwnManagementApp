/** The four charts of the last seven days in the Verlauf of the Windows app. */
export type WeekBar = { day: string; reached: boolean; share: number; value: number | null };

/** Bars of one chart: `share` is the height against the largest value or the goal, whichever is higher. */
export function weekBars(days: string[], values: Map<string, number>, goal: number, reached: (value: number) => boolean): WeekBar[] {
  const highest = Math.max(goal, ...days.map((day) => values.get(day) ?? 0), 1);
  return days.map((day) => {
    const value = values.get(day) ?? null;
    return { day, reached: value !== null && reached(value), share: (value ?? 0) / highest, value };
  });
}

/** Average of the days that have a value, null without any. Today is still running, so callers can leave it out with `skip`. */
export function weekAverage(bars: WeekBar[], skip?: string) {
  const values = bars.filter((bar) => bar.day !== skip && bar.value !== null).map((bar) => bar.value as number);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}
