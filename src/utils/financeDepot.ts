import { FinanceHolding, FinanceSavingsPlan } from "../types";
import { formatQuantity, formatShare } from "./money";

const INTERVALS: Record<string, string> = {
  biweekly: "Alle 2 Wochen",
  monthly: "Monatlich",
  quarterly: "Vierteljährlich",
  weekly: "Wöchentlich",
  yearly: "Jährlich"
};

const MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];

/** The rhythm of a savings plan in German. Scalable's own word is kept when it is none of the known ones. */
export const intervalText = (interval: string) => INTERVALS[interval.trim().toLowerCase()] ?? interval;

/** "Monatlich, nächste am 15. Jan." */
export function savingsPlanLine(plan: FinanceSavingsPlan) {
  if (!plan.nextDate) return intervalText(plan.interval);

  const next = new Date(plan.nextDate);
  return `${intervalText(plan.interval)}, nächste am ${next.getDate()}. ${MONTHS[next.getMonth()]}`;
}

/** "84,2 Stück, 61 %" under the name of a position. */
export const holdingMeta = (holding: FinanceHolding) => `${formatQuantity(holding.quantity)} Stück, ${formatShare(holding.sharePercent)}`;

/** The savings plan of a position, matched by ISIN. */
export const planOf = (holding: FinanceHolding, plans: FinanceSavingsPlan[]) => plans.find((plan) => plan.isin === holding.isin) ?? null;

/** Sum of all monthly plans. Plans with another rhythm are counted by what they take in a month, rounded to whole cents. */
export function monthlyPlanCents(plans: FinanceSavingsPlan[]) {
  const perMonth: Record<string, number> = { biweekly: 26 / 12, monthly: 1, quarterly: 1 / 3, weekly: 52 / 12, yearly: 1 / 12 };

  return Math.round(plans.reduce((sum, plan) => sum + plan.amountCents * (perMonth[plan.interval.trim().toLowerCase()] ?? 1), 0));
}
