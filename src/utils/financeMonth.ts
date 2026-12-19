import { FinanceMonth } from "../types";

const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** "Dezember" for a month key like "2026-12". */
export const monthName = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1] ?? month;

/** Share of the month's income that is already spent, whole percent, capped at 100. `null` without any income. */
export function spentShare(month: FinanceMonth) {
  if (month.incomeCents <= 0) return null;
  return Math.min(100, Math.round((Math.abs(month.spentCents) / month.incomeCents) * 100));
}

/** "69 % der Eingänge schon ausgegeben, 12 Tage übrig". */
export function monthSentence(month: FinanceMonth) {
  const share = spentShare(month);
  const days = `${month.daysLeft} ${month.daysLeft === 1 ? "Tag" : "Tage"} übrig`;
  return share === null ? `Noch keine Eingänge, ${days}` : `${share} % der Eingänge schon ausgegeben, ${days}`;
}
