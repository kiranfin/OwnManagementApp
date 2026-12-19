import { formatMoney, formatMoneyShort, formatPercentBp, formatQuantity, HIDDEN_AMOUNT } from "./money";

describe("formatMoney", () => {
  it("groups thousands and always shows two decimals", () => {
    expect(formatMoney(1756312)).toBe("17.563,12 €");
    expect(formatMoney(5)).toBe("0,05 €");
    expect(formatMoney(100000000)).toBe("1.000.000,00 €");
  });

  it("uses a minus sign for losses and a plus only when asked", () => {
    expect(formatMoney(-2384)).toBe("−23,84 €");
    expect(formatMoney(112000, { signed: true })).toBe("+1.120,00 €");
    expect(formatMoney(112000)).toBe("1.120,00 €");
    expect(formatMoney(0, { signed: true })).toBe("0,00 €");
  });

  it("hides the amount", () => {
    expect(formatMoney(1756312, { hidden: true })).toBe(HIDDEN_AMOUNT);
    expect(formatMoneyShort(1756312, { hidden: true })).toBe(HIDDEN_AMOUNT);
  });
});

describe("formatMoneyShort", () => {
  it("rounds to whole euros", () => {
    expect(formatMoneyShort(1756312)).toBe("17.563 €");
    expect(formatMoneyShort(12449, { signed: true })).toBe("+124 €");
    expect(formatMoneyShort(-85300, { signed: true })).toBe("−853 €");
  });

  it("does not show a sign for a rounded zero", () => {
    expect(formatMoneyShort(-20, { signed: true })).toBe("0 €");
  });
});

describe("formatPercentBp", () => {
  it("shows one decimal with a German comma", () => {
    expect(formatPercentBp(80)).toBe("0,8 %");
    expect(formatPercentBp(1680, { signed: true })).toBe("+16,8 %");
    expect(formatPercentBp(-40, { signed: true })).toBe("−0,4 %");
  });

  it("shows a rounded zero without a sign", () => {
    expect(formatPercentBp(2, { signed: true })).toBe("0,0 %");
  });
});

describe("formatQuantity", () => {
  it("trims zeros and uses a comma", () => {
    expect(formatQuantity("84.2000")).toBe("84,2");
    expect(formatQuantity("41")).toBe("41");
    expect(formatQuantity("0.0145")).toBe("0,0145");
  });

  it("keeps text that is not a number", () => {
    expect(formatQuantity("viel")).toBe("viel");
  });
});
