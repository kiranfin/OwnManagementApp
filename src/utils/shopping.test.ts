import { ShoppingItem, ShoppingList } from "../types";
import { formatQuantity, itemMeta, nextMarketColor, marketColors, parseEntry, parseQuantity, sectionCountLabel, sortItems } from "./shopping";

const item = (id: string, overrides: Partial<ShoppingItem> = {}) => ({ checked: false, id, marked: false, name: id, ...overrides }) as ShoppingItem;

describe("parseEntry", () => {
  it.each([
    ["2x Milch", { name: "Milch", quantity: "2 Stück" }],
    ["500 g Mehl", { name: "Mehl", quantity: "500 g" }],
    ["1,5 l wasser", { name: "Wasser", quantity: "1,5 l" }],
    ["1 Dose Mais", { name: "Mais", quantity: "1 Dose" }],
    ["brot", { name: "Brot", quantity: null }],
    ["0 Eier", { name: "0 Eier", quantity: null }]
  ])("splits %s", (input, expected) => {
    expect(parseEntry(input)).toEqual(expected);
  });
});

describe("parseQuantity", () => {
  it("reads quantities back for the stepper", () => {
    expect(parseQuantity("2 Stück")).toEqual({ amount: 2, unit: "Stück" });
    expect(parseQuantity("0,5 kg")).toEqual({ amount: 0.5, unit: "kg" });
    expect(parseQuantity("10er Packung")).toBeNull();
    expect(parseQuantity(null)).toBeNull();
  });

  it("formats amounts the German way", () => {
    expect(formatQuantity(1.256, "kg")).toBe("1,26 kg");
  });
});

describe("shopping lists", () => {
  it("sorts marked items first and checked ones last, keeping the written order", () => {
    const items = [item("a", { checked: true }), item("b"), item("c", { marked: true }), item("d")];

    expect(sortItems(items).map((entry) => entry.id)).toEqual(["c", "b", "d", "a"]);
  });

  it("summarizes a market", () => {
    expect(sectionCountLabel({ items: [] } as unknown as ShoppingList)).toBe("leer");
    expect(sectionCountLabel({ items: [item("a"), item("b", { checked: true })] } as unknown as ShoppingList)).toBe("1 offen, 1 erledigt");
    expect(itemMeta({ note: "bio", quantity: "2 Stück" })).toBe("2 Stück, bio");
  });

  it("picks a color no market uses yet", () => {
    const lists = [{ color: marketColors[0] }, { color: marketColors[1] }] as ShoppingList[];

    expect(nextMarketColor(lists)).toBe(marketColors[2]);
  });
});
