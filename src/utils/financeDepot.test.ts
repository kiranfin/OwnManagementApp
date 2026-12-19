import { FinanceHolding, FinanceSavingsPlan } from "../types";
import { holdingMeta, intervalText, monthlyPlanCents, planOf, savingsPlanLine } from "./financeDepot";

const plan = (overrides: Partial<FinanceSavingsPlan>): FinanceSavingsPlan => ({ amountCents: 10000, id: "p", interval: "monthly", isin: "IE00B4L5Y983", name: "MSCI World", nextDate: null, ...overrides });
const holding: FinanceHolding = { accountId: "a", costCents: 100000, dayChangeBp: 80, gain: null, id: "h", isin: "IE00B4L5Y983", name: "MSCI World", quantity: "84.2", sharePercent: 61, valueCents: 120000 };

describe("savings plans", () => {
  it("translates the rhythm and keeps unknown words", () => {
    expect(intervalText("monthly")).toBe("Monatlich");
    expect(intervalText("Weekly")).toBe("Wöchentlich");
    expect(intervalText("every second tuesday")).toBe("every second tuesday");
  });

  it("writes the line with the next date", () => {
    expect(savingsPlanLine(plan({ nextDate: new Date(2027, 0, 15).toISOString() }))).toBe("Monatlich, nächste am 15. Jan.");
    expect(savingsPlanLine(plan({}))).toBe("Monatlich");
  });

  it("sums the plans per month", () => {
    expect(monthlyPlanCents([plan({ amountCents: 10000 }), plan({ amountCents: 5000, id: "q" })])).toBe(15000);
    expect(monthlyPlanCents([plan({ amountCents: 1200, interval: "yearly" })])).toBe(100);
  });

  it("finds the plan of a position by ISIN", () => {
    expect(planOf(holding, [plan({ isin: "OTHER" }), plan({})])?.id).toBe("p");
    expect(planOf(holding, [])).toBeNull();
  });
});

describe("holdings", () => {
  it("writes quantity and share", () => {
    expect(holdingMeta(holding)).toBe("84,2 Stück, 61 %");
  });
});
