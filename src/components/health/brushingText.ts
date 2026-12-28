import { BrushingSession } from "../../types";
import { brushingSlot, brushingStreak, formatDayCount, formatDuration, HIGH_PRESSURE_SEC, sessionsByDay } from "../../utils/brushing";
import { shiftDay, todayDay } from "../../utils/nutritionDay";
import { formatClock, formatShortDate } from "../../utils/todoDates";

export type BrushingDayText = { headline: string; detail: string };

/** What is still to do on a day with too few brushings. Twice a day with the morning done means the evening is missing. */
function missingText(sessions: BrushingSession[], perDay: number) {
  const morningDone = sessions.length === 1 && brushingSlot(sessions[0].startedAt) === "Morgens";
  if (perDay === 2 && morningDone) return "Abends fehlt noch";
  return `Noch ${perDay - sessions.length} mal bis zum Ziel`;
}

/** The two lines of the card at the top of a day. */
export function brushingDayText(byDay: ReturnType<typeof sessionsByDay>, day: string, today: string, perDay: number): BrushingDayText {
  const sessions = byDay.get(day) ?? [];
  const isToday = day === today;
  const count = sessions.length;
  const streak = brushingStreak(byDay, perDay, today);
  const headline = count > 0 ? `${count} mal geputzt` : isToday ? "Noch nichts" : "Nichts eingetragen";

  if (count >= perDay) {
    const total = formatDuration(sessions.reduce((sum, session) => sum + session.durationSec, 0));
    return { detail: isToday && streak > 0 ? `${total} Min, ${formatDayCount(streak)} in Folge` : `${total} Min`, headline };
  }
  if (!isToday) return { detail: count > 0 ? `${count} von ${perDay}` : "Du kannst den Tag nachtragen", headline };
  if (count > 0) return { detail: missingText(sessions, perDay), headline };
  return { detail: streak > 0 ? `Bisher ${formatDayCount(streak)} in Folge` : `Ziel: ${perDay} mal am Tag`, headline };
}

/** The two lines of the tile on Heute: how often today against the goal, and what is missing or the streak. */
export function brushingTileText(byDay: ReturnType<typeof sessionsByDay>, today: string, perDay: number): BrushingDayText {
  const sessions = byDay.get(today) ?? [];
  const headline = `${Math.min(sessions.length, perDay)} von ${perDay}`;
  if (sessions.length < perDay) return { detail: missingText(sessions, perDay), headline };
  const streak = brushingStreak(byDay, perDay, today);
  return { detail: `${formatDayCount(streak)} in Folge`, headline };
}

/** The line of the Tagebuch row, e.g. "7:12 und 22:41 Uhr". */
export function brushingSummary(sessions: BrushingSession[], perDay: number, isToday: boolean) {
  if (sessions.length === 0) return isToday ? "Noch nichts geputzt" : "Nichts eingetragen";
  const times = sessions.map((session) => formatClock(session.startedAt)).join(" und ");
  if (sessions.length >= perDay || !isToday) return `${times} Uhr`;
  const missing = missingText(sessions, perDay);
  return `${times} Uhr, ${missing.charAt(0).toLowerCase()}${missing.slice(1)}`;
}

/** "12 s zu viel Druck" or "Druck gut", null without pressure values. */
export function pressureText(session: BrushingSession) {
  if (session.highPressureSec === null) return null;
  const tooMuch = session.highPressureSec >= HIGH_PRESSURE_SEC;
  return { text: tooMuch ? `${session.highPressureSec} s zu viel Druck` : "Druck gut", warn: tooMuch };
}

export function goalText(durationSec: number, goalSec: number) {
  const reached = durationSec >= goalSec;
  return { reached, text: reached ? "Ziel erreicht" : `${goalSec - durationSec} s zu kurz` };
}

/** "1,9 N". */
export const formatNewton = (millinewton: number) => `${(millinewton / 1000).toFixed(1).replace(".", ",")} N`;

/** "abgeholt um 22:43", "abgeholt gestern" or with the date. */
export function fetchedText(lastFetchAt: number | null, now = new Date()) {
  if (lastFetchAt === null) return "noch nichts abgeholt";
  const date = new Date(lastFetchAt);
  const day = todayDay(date);
  if (day === todayDay(now)) return `abgeholt um ${formatClock(date)}`;
  return day === shiftDay(todayDay(now), -1) ? "abgeholt gestern" : `abgeholt am ${formatShortDate(date)}`;
}
