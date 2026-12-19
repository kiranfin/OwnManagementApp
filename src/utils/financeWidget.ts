import { FinanceOverview } from "../types";
import { overviewNotice } from "./financeView";
import { HIDDEN_AMOUNT, formatMoneyShort } from "./money";

export type FinanceTile = {
  /** Under the total: "+124 € heute", or the dots while hidden. Empty when nothing moved or nothing is known. */
  caption: string;
  /** Amber line when Scalable needs a new login. It makes the tile open Verbindungen. */
  notice: string | null;
  /** "17.563 €", or the dots while hidden. */
  total: string;
};

/** What the Heute tile shows. `hidden` is the eye of Finanzen or a locked module, both show dots instead of amounts. */
export function financeTile(overview: FinanceOverview, hidden: boolean, now: Date): FinanceTile {
  const dayCents = overview.accounts.reduce((sum, account) => sum + (account.dayChange?.cents ?? 0), 0);
  const hasDayChange = overview.accounts.some((account) => account.dayChange !== null);
  const notice = overviewNotice(overview.connections, now);
  const noticeText = notice ? (notice.kind === "expires" ? "Scalable läuft bald ab, tippen zum Anmelden" : "Scalable abgemeldet, tippen zum Anmelden") : null;

  return {
    caption: hidden ? "Heute ••••" : hasDayChange ? `${formatMoneyShort(dayCents, { signed: true })} heute` : "",
    notice: noticeText,
    total: hidden ? HIDDEN_AMOUNT : formatMoneyShort(overview.totalCents)
  };
}
