import { FinanceAccount, FinanceConnection, FinanceOverviewAccount, FinanceRange, FinanceTransaction } from "../types";
import { formatMoney, formatMoneyShort, formatPercentBp, formatShare } from "./money";
import type { StatusTone } from "../components/ui/StatusPill";

export const RANGE_OPTIONS: { label: string; value: FinanceRange }[] = [
  { label: "1W", value: "1W" },
  { label: "1M", value: "1M" },
  { label: "6M", value: "6M" },
  { label: "1J", value: "1J" }
];

const RANGE_TEXT: Record<FinanceRange, string> = { "1J": "in 1 Jahr", "1M": "in 1 Monat", "1W": "in 1 Woche", "6M": "in 6 Monaten" };

/** "+853 €, +6,1 % in 1 Monat", or only the dots while amounts are hidden. Nothing while the history is too short for a change. */
export function rangeDeltaText(change: { deltaBp: number | null; deltaCents: number | null }, range: FinanceRange, hidden: boolean) {
  if (change.deltaCents === null) return "";
  if (hidden) return "••••";

  const percent = change.deltaBp === null ? "" : `, ${formatPercentBp(change.deltaBp, { signed: true })}`;

  return `${formatMoneyShort(change.deltaCents, { signed: true })}${percent} ${RANGE_TEXT[range]}`;
}

/** "+2.140 €, +16,8 %" for what a depot gained since the purchases. Hidden amounts show the dots. */
export const gainText = (gain: { bp: number; cents: number }, hidden: boolean) => (hidden ? "••••" : `${formatMoney(gain.cents, { signed: true })}, ${formatPercentBp(gain.bp, { signed: true })}`);

const MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const dayStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;
const pad = (value: number) => String(value).padStart(2, "0");

/** "Heute", "Gestern", else "15.12." for a compact list. */
export function shortDay(iso: string, now: Date) {
  const date = new Date(iso);
  const diff = Math.round((dayStart(now) - dayStart(date)) / DAY_MS);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Gestern";
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.`;
}

/** "Heute", "Gestern", else "Di, 15. Dez." for the headline of a day. */
export function dayHeadline(iso: string, now: Date) {
  const date = new Date(iso);
  const diff = Math.round((dayStart(now) - dayStart(date)) / DAY_MS);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Gestern";
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
}

/** "Sa, 19. Dez. 2026" for the detail rows. */
export function longDay(iso: string) {
  const date = new Date(iso);
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "Heute, 14:32" or "Gestern, 22:10" or "15.12., 09:05" for a moment, the line under a header. */
export function stand(iso: string | null, now: Date) {
  if (!iso) return "Noch nicht abgerufen";
  const date = new Date(iso);
  return `${shortDay(iso, now)}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "Stand heute, 14:32" for the line under a header. */
export const standLine = (iso: string | null, now: Date) => (iso ? `Stand ${stand(iso, now).replace(/^(Heute|Gestern)/, (word) => word.toLowerCase())}` : "Noch nicht abgerufen");

export const transactionTitle = (transaction: FinanceTransaction) => transaction.counterparty ?? transaction.purpose?.split("\n")[0] ?? "Umsatz";

/** The line under the name: how it was booked, else the first line of the purpose. */
export function transactionMeta(transaction: FinanceTransaction) {
  const purpose = transaction.purpose?.split("\n")[0];
  return [transaction.kind, transaction.counterparty ? purpose : null].filter(Boolean).join(", ");
}

export const transactionInitial = (transaction: FinanceTransaction) => transactionTitle(transaction).trim().charAt(0).toUpperCase() || "?";

export type DayGroup = { items: FinanceTransaction[]; key: string; label: string; sumCents: number };

/** Groups bookings (newest first) by calendar day. Keeps the order of the list. */
export function groupByDay(transactions: FinanceTransaction[], now: Date): DayGroup[] {
  const groups: DayGroup[] = [];

  for (const transaction of transactions) {
    const date = new Date(transaction.bookingDate);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const last = groups[groups.length - 1];

    if (last?.key === key) {
      last.items.push(transaction);
      last.sumCents += transaction.amountCents;
    } else {
      groups.push({ items: [transaction], key, label: dayHeadline(transaction.bookingDate, now), sumCents: transaction.amountCents });
    }
  }

  return groups;
}

export type TransactionFilter = "all" | "in" | "out";

export const FILTER_OPTIONS: { label: string; value: TransactionFilter }[] = [
  { label: "Alle", value: "all" },
  { label: "Eingänge", value: "in" },
  { label: "Ausgänge", value: "out" }
];

export const matchesFilter = (transaction: FinanceTransaction, filter: TransactionFilter) =>
  filter === "all" || (filter === "in" ? transaction.amountCents > 0 : transaction.amountCents < 0);

const ACCOUNT_NAMES: Record<FinanceAccount["kind"], string> = { CARD: "Karte", CASH: "Verrechnungskonto", DEPOT: "Depot", GIRO: "Girokonto", SAVINGS: "Sparkonto" };

/** The account's own name when it is meaningful, else the kind of account in German. */
export const accountName = (account: FinanceAccount) => (account.kind === "DEPOT" || account.kind === "CASH" ? ACCOUNT_NAMES[account.kind] : account.name || ACCOUNT_NAMES[account.kind]);

/** The line under the account name on the overview: the institution, for the settlement account also what it is. */
export const accountMeta = (account: FinanceAccount) => (account.kind === "CASH" ? "Scalable, Verrechnungskonto" : account.institution);

/** The small line under the value: the change of today for a depot, else the share of the total. Shares only, while hidden. */
export function accountSub(account: FinanceOverviewAccount, hidden: boolean): { text: string; tone: "muted" | "success" | "danger" } {
  if (account.dayChange && !hidden) {
    const text = `${formatPercentBp(account.dayChange.bp, { signed: true })} heute`;
    return { text, tone: account.dayChange.bp < 0 ? "danger" : "success" };
  }

  return { text: formatShare(account.sharePercent), tone: "muted" };
}

export type AllocationSlice = { id: string; name: string; percent: number };

/** The bar under the hero: one slice per account that has a positive balance, sized by its share. */
export function allocationSlices(accounts: FinanceOverviewAccount[]): AllocationSlice[] {
  return accounts.filter((account) => (account.balanceCents ?? 0) > 0).map((account) => ({ id: account.id, name: accountName(account), percent: account.sharePercent }));
}

/** "Depot 85 Prozent, Girokonto 13 Prozent" for screen readers. */
export const allocationLabel = (slices: AllocationSlice[]) => `Aufteilung: ${slices.map((slice) => `${slice.name} ${slice.percent} Prozent`).join(", ")}`;

/** Whole days until a Scalable login ends, never below 0. */
export const daysUntil = (iso: string, now: Date) => Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY_MS));

export type ConnectionState = { label: string; tone: StatusTone };

/** The pill of a connection: what is wrong, or "Verbunden". */
export function connectionState(connection: FinanceConnection, now: Date): ConnectionState {
  if (connection.status === "EXPIRED") return { label: "Abgelaufen", tone: "danger" };
  if (connection.status === "NEEDS_APPROVAL") return { label: connection.kind === "SCALABLE" ? "Anmeldung nötig" : "Freigabe nötig", tone: "warning" };
  if (connection.status === "FAILING") return { label: "Abruf klappt nicht", tone: "danger" };
  if (connection.kind === "SCALABLE" && connection.expiresAt && daysUntil(connection.expiresAt, now) <= 1) return { label: "Läuft ab", tone: "warning" };
  return { label: "Verbunden", tone: "success" };
}

/** "Noch 6 Tage", "Noch 1 Tag", or "Seit gestern abgelaufen" for the login of Scalable. */
export function loginLeftText(expiresAt: string, now: Date) {
  if (new Date(expiresAt).getTime() <= now.getTime()) return `Seit ${shortDay(expiresAt, now).toLowerCase()} abgelaufen`;
  const days = daysUntil(expiresAt, now);
  return `Noch ${days} ${days === 1 ? "Tag" : "Tage"}`;
}

/** The sentence for the Scalable notice on the overview, `null` while nothing needs the person. */
export function overviewNotice(connections: FinanceConnection[], now: Date): { kind: "expired" | "expires"; message: string; title: string } | null {
  const scalable = connections.find((connection) => connection.kind === "SCALABLE");
  if (!scalable) return null;

  if (scalable.status === "EXPIRED" || scalable.status === "NEEDS_APPROVAL") {
    return { kind: "expired", message: "Die Anmeldung bei Scalable ist abgelaufen. Das Depot zeigt den letzten Stand.", title: "Scalable braucht eine neue Anmeldung" };
  }

  if (scalable.expiresAt && daysUntil(scalable.expiresAt, now) <= 1) {
    return { kind: "expires", message: "Die Anmeldung bei Scalable endet bald. Melde dich jetzt neu an, dann bleibt das Depot aktuell.", title: "Scalable läuft bald ab" };
  }

  return null;
}
