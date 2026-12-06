import { ShoppingItem, ShoppingList } from "../types";

/** Colors a market can have. The user picks one, so these stay fixed hex values in both modes (documented exception in DESIGN.md). */
export const marketColors = ["#6366F1", "#8B5CF6", "#F43F5E", "#F97316", "#F59E0B", "#10B981", "#06B6D4", "#0EA5E9"];

export const quantityUnits = ["Stück", "g", "kg", "ml", "l", "Pack", "Dosen"] as const;
export type QuantityUnit = (typeof quantityUnits)[number];

export function marketColor(list: ShoppingList, index: number) {
  return list.color ?? marketColors[index % marketColors.length];
}

/** First color no market uses yet, so new markets look different from the existing ones. */
export function nextMarketColor(lists: ShoppingList[]) {
  const used = new Set(lists.map((list) => list.color));
  return marketColors.find((color) => !used.has(color)) ?? marketColors[lists.length % marketColors.length];
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function toUnit(raw: string | undefined): QuantityUnit {
  const unit = (raw ?? "").toLowerCase();
  if (unit === "g" || unit === "kg" || unit === "ml" || unit === "l") return unit;
  if (unit === "pack" || unit === "packung") return "Pack";
  if (unit === "dose" || unit === "dosen") return "Dosen";
  return "Stück";
}

function parseAmount(raw: string) {
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function formatAmount(amount: number) {
  return String(Math.round(amount * 100) / 100).replace(".", ",");
}

export function formatQuantity(amount: number, unit: QuantityUnit) {
  if (unit === "Dosen" && amount === 1) return "1 Dose";
  return `${formatAmount(amount)} ${unit}`;
}

const entryPattern = /^(\d+(?:[.,]\d+)?)\s*(stück|stk|packung|pack|dosen|dose|kg|ml|g|l|x)?\s+(.+)$/i;

/**
 * Splits what was typed into name and quantity.
 * "2x Milch" → Milch, 2 Stück. "500 g Mehl" → Mehl, 500 g. "Milch" → Milch without quantity.
 */
export function parseEntry(text: string): { name: string; quantity: string | null } {
  const trimmed = text.trim();
  const match = trimmed.match(entryPattern);
  const amount = match ? parseAmount(match[1]) : null;
  if (!match || amount === null) return { name: capitalize(trimmed), quantity: null };

  return { name: capitalize(match[3].trim()), quantity: formatQuantity(amount, toUnit(match[2])) };
}

/** Reads "2 Stück" or "500 g" back into amount and unit for the stepper. Null for free text like "10er Packung". */
export function parseQuantity(quantity: string | null): { amount: number; unit: QuantityUnit } | null {
  if (!quantity) return null;
  const match = quantity.trim().match(/^(\d+(?:[.,]\d+)?)\s*(stück|stk|packung|pack|dosen|dose|kg|ml|g|l)?$/i);
  const amount = match ? parseAmount(match[1]) : null;
  if (!match || amount === null) return null;

  return { amount, unit: toUnit(match[2]) };
}

/** Step of the + and - buttons in the item sheet. */
export function quantityStep(unit: QuantityUnit) {
  if (unit === "g" || unit === "ml") return 100;
  if (unit === "kg" || unit === "l") return 0.5;
  return 1;
}

/** Open items first (marked ones on top), checked ones at the end. Keeps the written order inside each group. */
export function sortItems(items: ShoppingItem[]) {
  const rank = (item: ShoppingItem) => (item.checked ? 2 : item.marked ? 0 : 1);
  return items
    .map((item, index) => ({ index, item }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map(({ item }) => item);
}

export function itemMeta(item: Pick<ShoppingItem, "note" | "quantity">) {
  return [item.quantity, item.note].filter(Boolean).join(", ");
}

export function sectionCountLabel(list: ShoppingList) {
  if (!list.items.length) return "leer";
  const open = list.items.filter((item) => !item.checked).length;
  const done = list.items.length - open;
  return done ? `${open} offen, ${done} erledigt` : `${open} offen`;
}
