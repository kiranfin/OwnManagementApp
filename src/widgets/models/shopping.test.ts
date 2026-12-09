import { ShoppingItem, ShoppingList } from "../../types";
import { fitMarkets, focusMarket, ITEM_ROW, MARKET_ROW, MORE_ROW, openItemNames, openItems, otherMarketsLine, shoppingTotals, totalsLine } from "./shopping";

function item(id: string, patch: Partial<ShoppingItem> = {}): ShoppingItem {
  return {
    checked: false,
    checkedAt: null,
    checkedBy: null,
    createdAt: "2026-12-01T00:00:00Z",
    createdBy: null,
    id,
    marked: false,
    name: id,
    note: null,
    quantity: null,
    shoppingListId: "x",
    ...patch
  };
}

function list(id: string, items: ShoppingItem[], color: string | null = null): ShoppingList {
  return { color, householdId: null, id, items, name: id, position: 0, shared: false };
}

const rewe = list("Rewe", [item("Bananen"), item("Spülmittel", { checked: true }), item("Geschenkpapier", { marked: true }), item("Hafermilch", { quantity: "2 Stück" })], "#10B981");
const dm = list("dm", [item("Zahnpasta"), item("Duschgel"), item("Seife")], "#F43F5E");

describe("shoppingTotals", () => {
  it("counts open items and the markets that have some", () => {
    const totals = shoppingTotals([rewe, dm, list("leer", [])]);
    expect(totals.open).toBe(6);
    expect(totalsLine(totals)).toBe("6 offen in 2 Märkten");
  });

  it("uses the singular for one market", () => {
    expect(totalsLine(shoppingTotals([dm]))).toBe("3 offen in 1 Markt");
  });
});

describe("fitMarkets", () => {
  it("puts marked items first and ticked ones last", () => {
    const [block] = fitMarkets([rewe], 400);
    expect(block.items.map((entry) => entry.name)).toEqual(["Geschenkpapier", "Bananen", "Hafermilch", "Spülmittel"]);
    expect(block.hidden).toBe(0);
  });

  it("keeps the order of the markets and the market color", () => {
    const blocks = fitMarkets([rewe, dm], 400);
    expect(blocks.map((block) => block.list.id)).toEqual(["Rewe", "dm"]);
    expect(blocks[1].color).toBe("#F43F5E");
  });

  it("sums up what does not fit in one more row", () => {
    const space = MARKET_ROW + 2 * ITEM_ROW + MORE_ROW;
    const [block] = fitMarkets([rewe], space);
    expect(block.items).toHaveLength(2);
    expect(block.hidden).toBe(2);
  });

  it("stops before a market that has no room for its heading and one item", () => {
    const blocks = fitMarkets([rewe, dm], MARKET_ROW + 4 * ITEM_ROW + 10);
    expect(blocks).toHaveLength(1);
  });

  it("shows nothing when even one market does not fit", () => {
    expect(fitMarkets([rewe], MARKET_ROW)).toEqual([]);
  });
});

describe("smaller layouts", () => {
  it("focus on the first market with open items", () => {
    const done = list("fertig", [item("a", { checked: true })]);
    expect(focusMarket([done, dm])?.list.id).toBe("dm");
    expect(focusMarket([done])?.list.id).toBe("fertig");
    expect(focusMarket([])).toBeNull();
  });

  it("list open items only, limited", () => {
    expect(openItems(rewe, 2).map((entry) => entry.name)).toEqual(["Geschenkpapier", "Bananen"]);
  });

  it("name the open items themselves for the 2x1 layout, marked first and ticked ones left out", () => {
    expect(openItemNames(rewe)).toBe("Geschenkpapier, Bananen, Hafermilch");
    expect(openItemNames(list("fertig", [item("a", { checked: true })]))).toBe("");
  });

  it("point at the other markets", () => {
    expect(otherMarketsLine([rewe, dm], rewe)).toBe("dm: 3 offen");
    expect(otherMarketsLine([rewe], rewe)).toBeNull();
  });
});
