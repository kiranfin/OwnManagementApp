import { FinanceOverview } from "../types";
import { financeTile } from "./financeWidget";

const now = new Date(2026, 11, 19, 14, 32);
const base: FinanceOverview = {
  accounts: [
    { balanceAt: null, balanceCents: 1500000, connectionId: "s", currency: "EUR", dayChange: { bp: 80, cents: 12400 }, ibanMasked: null, id: "d", institution: "Scalable", kind: "DEPOT", name: "Depot", sharePercent: 85, visible: true },
    { balanceAt: null, balanceCents: 256312, connectionId: "b", currency: "EUR", dayChange: null, ibanMasked: null, id: "g", institution: "Bank", kind: "GIRO", name: "Giro", sharePercent: 15, visible: true }
  ],
  asOf: null,
  connections: [{ expiresAt: new Date(2026, 11, 25).toISOString(), id: "s", institution: "Scalable", kind: "SCALABLE", lastError: null, lastSuccessAt: null, status: "OK" }],
  ranges: { "1J": { deltaBp: null, deltaCents: null, points: [] }, "1M": { deltaBp: null, deltaCents: null, points: [] }, "1W": { deltaBp: null, deltaCents: null, points: [] }, "6M": { deltaBp: null, deltaCents: null, points: [] } },
  recent: [],
  totalCents: 1756312
};

describe("financeTile", () => {
  it("shows the total in whole euros and the change of today", () => {
    expect(financeTile(base, false, now)).toEqual({ caption: "+124 € heute", notice: null, total: "17.563 €" });
  });

  it("shows only dots while hidden", () => {
    expect(financeTile(base, true, now)).toEqual({ caption: "Heute ••••", notice: null, total: "•••• €" });
  });

  it("has no caption without a change of today", () => {
    expect(financeTile({ ...base, accounts: [base.accounts[1]] }, false, now).caption).toBe("");
  });

  it("asks for a new login when Scalable ends", () => {
    const ending = { ...base, connections: [{ ...base.connections[0], expiresAt: new Date(2026, 11, 20).toISOString() }] };

    expect(financeTile(ending, false, now).notice).toBe("Scalable läuft bald ab, tippen zum Anmelden");
    expect(financeTile({ ...base, connections: [{ ...base.connections[0], status: "EXPIRED" }] }, false, now).notice).toBe("Scalable abgemeldet, tippen zum Anmelden");
  });
});
