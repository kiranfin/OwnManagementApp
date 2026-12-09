/** From this maximum temperature on a day counts as hot. */
export const HOT_DAY_CELSIUS = 28;
/** Extra water on a hot day, in ml. */
export const HOT_DAY_BONUS_ML = 500;

/**
 * Water goal of today. The backend only stores the base goal and the switch, the app adds the bonus
 * because it knows today's weather (from the cache of the Wetter module).
 */
export function effectiveWaterGoal(goalMl: number, hotDayBonus: boolean, maxTemperatureC: number | null | undefined) {
  const hot = hotDayBonus && typeof maxTemperatureC === "number" && maxTemperatureC >= HOT_DAY_CELSIUS;
  return hot ? goalMl + HOT_DAY_BONUS_ML : goalMl;
}
