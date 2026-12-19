import { FinanceConnection, FinanceOverviewAccount, FinanceTransaction } from "../types";
import {
  accountSub,
  allocationLabel,
  allocationSlices,
  connectionState,
  dayHeadline,
  groupByDay,
  loginLeftText,
  matchesFilter,
  overviewNotice,
  gainText,
  rangeDeltaText,
  shortDay,
  standLine,
  stand,
  transactionInitial,
  transactionMeta,
  transactionTitle
} from "./financeView";

// Saturday, 19 December 2026, 14:32 on the phone's clock.
const now = new Date(2026, 11, 19, 14, 32);
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

const tx = (overrides: Partial<FinanceTransaction>): FinanceTransaction => ({
  accountId: "a1",
  amountCents: -2384,
  bookingDate: at(19),
  counterparty: "REWE Markt Vaihingen",
  id: "t1",
  kind: "Kartenzahlung",
  pending: false,
  purpose: "Kartenzahlung girocard\n18.12. 17:42",
  valueDate: null,
  ...overrides
});

const account = (overrides: Partial<FinanceOverviewAccount>): FinanceOverviewAccount => ({
  balanceAt: null,
  balanceCents: 100,
  connectionId: "c1",
  currency: "EUR",
  dayChange: null,
  ibanMasked: null,
  id: "x",
  institution: "Kreissparkasse",
  kind: "GIRO",
  name: "Girokonto",
  sharePercent: 13,
  visible: true,
  ...overrides
});

const connection = (overrides: Partial<FinanceConnection>): FinanceConnection => ({ expiresAt: null, id: "c", institution: "Scalable Capital", kind: "SCALABLE", lastError: null, lastSuccessAt: null, status: "OK", ...overrides });

describe("days", () => {
  it("says Heute and Gestern, then the date", () => {
    expect(shortDay(at(19), now)).toBe("Heute");
    expect(shortDay(at(18), now)).toBe("Gestern");
    expect(shortDay(at(15), now)).toBe("15.12.");
    expect(dayHeadline(at(15), now)).toBe("Di, 15. Dez.");
  });

  it("writes the stand of a moment", () => {
    expect(stand(new Date(2026, 11, 19, 9, 5).toISOString(), now)).toBe("Heute, 09:05");
    expect(stand(null, now)).toBe("Noch nicht abgerufen");
  });
});

describe("rangeDeltaText", () => {
  it("names the range and hides the amount", () => {
    expect(rangeDeltaText({ deltaBp: null, deltaCents: 85300 }, "1M", false)).toBe("+853 € in 1 Monat");
    expect(rangeDeltaText({ deltaBp: -120, deltaCents: -1000 }, "1W", false)).toBe("−10 €, −1,2 % in 1 Woche");
    expect(rangeDeltaText({ deltaBp: 168, deltaCents: 13788 }, "1M", false)).toBe("+138 €, +1,7 % in 1 Monat");
    expect(rangeDeltaText({ deltaBp: 168, deltaCents: 85300 }, "1M", true)).toBe("••••");
    expect(rangeDeltaText({ deltaBp: null, deltaCents: null }, "1M", false)).toBe("");
  });
});

describe("gainText", () => {
  it("gives amount and percent, or the dots", () => {
    expect(gainText({ bp: 1680, cents: 214012 }, false)).toBe("+2.140,12 €, +16,8 %");
    expect(gainText({ bp: 1680, cents: 214012 }, true)).toBe("••••");
  });
});

describe("transactions", () => {
  it("uses the counterparty as the title and the kind as the line below", () => {
    expect(transactionTitle(tx({}))).toBe("REWE Markt Vaihingen");
    expect(transactionMeta(tx({}))).toBe("Kartenzahlung, Kartenzahlung girocard");
    expect(transactionInitial(tx({}))).toBe("R");
  });

  it("falls back to the purpose when there is no counterparty", () => {
    const bare = tx({ counterparty: null, kind: null });

    expect(transactionTitle(bare)).toBe("Kartenzahlung girocard");
    expect(transactionMeta(bare)).toBe("");
  });

  it("groups by day and sums each day", () => {
    const groups = groupByDay([tx({ id: "1" }), tx({ amountCents: -5800, id: "2" }), tx({ amountCents: 112000, bookingDate: at(15), id: "3" })], now);

    expect(groups.map((group) => [group.label, group.sumCents, group.items.length])).toEqual([
      ["Heute", -8184, 2],
      ["Di, 15. Dez.", 112000, 1]
    ]);
  });

  it("filters incoming and outgoing", () => {
    expect(matchesFilter(tx({ amountCents: 100 }), "in")).toBe(true);
    expect(matchesFilter(tx({ amountCents: 100 }), "out")).toBe(false);
    expect(matchesFilter(tx({ amountCents: -100 }), "out")).toBe(true);
    expect(matchesFilter(tx({ amountCents: -100 }), "all")).toBe(true);
  });
});

describe("accounts", () => {
  it("shows the day change of a depot and the share of everything else", () => {
    expect(accountSub(account({ dayChange: { bp: 80, cents: 100 }, kind: "DEPOT" }), false)).toEqual({ text: "+0,8 % heute", tone: "success" });
    expect(accountSub(account({ dayChange: { bp: -40, cents: -100 }, kind: "DEPOT" }), false)).toEqual({ text: "−0,4 % heute", tone: "danger" });
    expect(accountSub(account({}), false)).toEqual({ text: "13 %", tone: "muted" });
  });

  it("shows only the share while amounts are hidden", () => {
    expect(accountSub(account({ dayChange: { bp: 80, cents: 100 }, kind: "DEPOT", sharePercent: 85 }), true)).toEqual({ text: "85 %", tone: "muted" });
  });

  it("makes slices of accounts with a balance", () => {
    const slices = allocationSlices([account({ id: "d", kind: "DEPOT", sharePercent: 85 }), account({ id: "g", sharePercent: 13 }), account({ balanceCents: 0, id: "z" })]);

    expect(slices.map((slice) => slice.id)).toEqual(["d", "g"]);
    expect(allocationLabel(slices)).toBe("Aufteilung: Depot 85 Prozent, Girokonto 13 Prozent");
  });
});

describe("connections", () => {
  it("names the state of a connection", () => {
    expect(connectionState(connection({ expiresAt: at(25) }), now)).toEqual({ label: "Verbunden", tone: "success" });
    expect(connectionState(connection({ expiresAt: at(20) }), now)).toEqual({ label: "Läuft ab", tone: "warning" });
    expect(connectionState(connection({ status: "EXPIRED" }), now)).toEqual({ label: "Abgelaufen", tone: "danger" });
    expect(connectionState(connection({ kind: "FINTS", status: "NEEDS_APPROVAL" }), now)).toEqual({ label: "Freigabe nötig", tone: "warning" });
  });

  it("counts the days of a login", () => {
    expect(loginLeftText(at(25), now)).toBe("Noch 6 Tage");
    expect(loginLeftText(at(20), now)).toBe("Noch 1 Tag");
    expect(loginLeftText(at(18), now)).toBe("Seit gestern abgelaufen");
  });

  it("only asks for attention when Scalable needs it", () => {
    expect(overviewNotice([connection({ expiresAt: at(25) })], now)).toBeNull();
    expect(overviewNotice([connection({ expiresAt: at(20) })], now)?.kind).toBe("expires");
    expect(overviewNotice([connection({ status: "EXPIRED" })], now)?.kind).toBe("expired");
    expect(overviewNotice([connection({ kind: "FINTS" })], now)).toBeNull();
  });
});

describe("standLine", () => {
  it("lowercases Heute and Gestern after Stand", () => {
    expect(standLine(new Date(2026, 11, 19, 14, 32).toISOString(), now)).toBe("Stand heute, 14:32");
    expect(standLine(new Date(2026, 11, 15, 8, 0).toISOString(), now)).toBe("Stand 15.12., 08:00");
    expect(standLine(null, now)).toBe("Noch nicht abgerufen");
  });
});
