import { ShoppingItem, ShoppingList } from "../../types";
import { marketColor, sortItems } from "../../utils/shopping";

/** Heights in dp of the rows of the 4x4 layout, as drawn in the canvas. */
export const MARKET_ROW = 24;
export const MARKET_GAP = 8;
export const ITEM_ROW = 28;
export const MORE_ROW = 16;

export type MarketBlock = {
  color: string;
  /** Items that fit, marked first, ticked ones last. */
  items: ShoppingItem[];
  /** Items that did not fit, "n weitere in dm". */
  hidden: number;
  list: ShoppingList;
  open: number;
};

/** Markets that have at least one item, in the order of the app, with their color. */
export function marketsWithItems(lists: ShoppingList[]) {
  return lists.filter((list) => list.items.length > 0).map((list) => ({ color: marketColor(list, lists.indexOf(list)), list, open: list.items.filter((item) => !item.checked).length }));
}

/** Open items over all markets and the markets that have some, for "9 offen in 2 Märkten". */
export function shoppingTotals(lists: ShoppingList[]) {
  const withOpen = lists.filter((list) => list.items.some((item) => !item.checked));
  return { markets: withOpen, open: withOpen.reduce((sum, list) => sum + list.items.filter((item) => !item.checked).length, 0) };
}

export function totalsLine(totals: ReturnType<typeof shoppingTotals>) {
  const count = totals.markets.length;
  return `${totals.open} offen in ${count} ${count === 1 ? "Markt" : "Märkten"}`;
}

/**
 * Fills `available` dp with markets and their items for the 4x4 widget. A market needs its heading and at least
 * one item, otherwise the list stops. Items that do not fit are summed up in one "n weitere" row.
 */
export function fitMarkets(lists: ShoppingList[], available: number): MarketBlock[] {
  const blocks: MarketBlock[] = [];
  let left = available;

  for (const { color, list, open } of marketsWithItems(lists)) {
    const heading = (blocks.length ? MARKET_GAP : 0) + MARKET_ROW;
    if (left < heading + ITEM_ROW) break;
    left -= heading;

    const sorted = sortItems(list.items);
    const allFit = sorted.length * ITEM_ROW <= left;
    const count = allFit ? sorted.length : Math.max(1, Math.floor((left - MORE_ROW) / ITEM_ROW));
    const hidden = sorted.length - count;
    left -= count * ITEM_ROW + (hidden > 0 ? MORE_ROW : 0);
    blocks.push({ color, hidden, items: sorted.slice(0, count), list, open });
  }

  return blocks;
}

/** The market the smaller layouts show: the first one with open items, else the first one with any items. */
export function focusMarket(lists: ShoppingList[]) {
  const markets = marketsWithItems(lists);
  return markets.find((market) => market.open > 0) ?? markets[0] ?? null;
}

/** Open items of a market in the order of the app (marked first), at most `limit`. */
export function openItems(list: ShoppingList, limit: number) {
  return sortItems(list.items.filter((item) => !item.checked)).slice(0, limit);
}

/** "dm: 3 offen" for the cell in the 4x2 grid that points at the other markets. */
export function otherMarketsLine(lists: ShoppingList[], current: ShoppingList) {
  const others = shoppingTotals(lists.filter((list) => list.id !== current.id));
  if (!others.markets.length) return null;
  return others.markets.length === 1 ? `${others.markets[0].name}: ${others.open} offen` : `${others.markets.length} weitere Märkte: ${others.open} offen`;
}

/** "Geschenkpapier, Bananen, Hafermilch" for the 2x1 widget: the open items of a market in the order of the app. */
export function openItemNames(list: ShoppingList) {
  return openItems(list, list.items.length)
    .map((item) => item.name)
    .join(", ");
}
