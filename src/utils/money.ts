/** Shown instead of an amount while the eye is on or the module is locked. */
export const HIDDEN_AMOUNT = "•••• €";

const MINUS = "−";

function group(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function signOf(cents: number, signed: boolean) {
  if (cents < 0) return MINUS;
  return signed && cents > 0 ? "+" : "";
}

/** "17.563,12 €". With `signed` a plus in front of a gain, and a minus sign in front of a loss either way. */
export function formatMoney(cents: number, options: { hidden?: boolean; signed?: boolean } = {}) {
  if (options.hidden) return HIDDEN_AMOUNT;

  const abs = Math.abs(Math.round(cents));
  const euros = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");

  return `${signOf(cents, Boolean(options.signed))}${group(String(euros))},${rest} €`;
}

/** "17.563 €", rounded to whole euros, for tiles and chart deltas. */
export function formatMoneyShort(cents: number, options: { hidden?: boolean; signed?: boolean } = {}) {
  if (options.hidden) return HIDDEN_AMOUNT;

  const euros = Math.round(Math.abs(cents) / 100);

  return `${signOf(euros === 0 ? 0 : cents, Boolean(options.signed))}${group(String(euros))} €`;
}

/** Basis points as percent with one decimal: 80 becomes "0,8 %", -40 with `signed` becomes "−0,4 %". */
export function formatPercentBp(bp: number, options: { signed?: boolean } = {}) {
  const tenths = Math.round(Math.abs(bp) / 10);
  const text = `${Math.floor(tenths / 10)},${tenths % 10} %`;

  return `${signOf(tenths === 0 ? 0 : bp, Boolean(options.signed))}${text}`;
}

/** Whole percent of a share: 61 becomes "61 %". */
export const formatShare = (percent: number) => `${percent} %`;

/** "84,2" from the decimal text of the backend: trailing zeros go, the comma is German. */
export function formatQuantity(quantity: string) {
  const number = Number(quantity);

  if (!Number.isFinite(number)) return quantity;

  return String(Number(number.toFixed(4))).replace(".", ",");
}
