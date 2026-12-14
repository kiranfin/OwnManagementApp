import { GiftIdea } from "../types";
import { formatGiftPrice, giftCountLabel, openGiftCount, parsePriceToCents, sortGifts } from "./gifts";

const gift = (id: string, position: number, done = false): GiftIdea => ({ done, doneAt: null, id, note: null, position, priceCents: null, title: id, url: null });

describe("gift ideas", () => {
  it("counts only the open ideas", () => {
    expect(openGiftCount({ giftIdeas: [gift("a", 0), gift("b", 1, true), gift("c", 2)] })).toBe(2);
    expect(openGiftCount({})).toBe(0);
  });

  it("labels the list row", () => {
    expect(giftCountLabel({ giftIdeas: [gift("a", 0)] })).toBe("1 Idee");
    expect(giftCountLabel({ giftIdeas: [gift("a", 0), gift("b", 1)] })).toBe("2 Ideen");
    expect(giftCountLabel({ giftIdeas: [gift("a", 0, true)] })).toBeNull();
  });

  it("puts bought ideas last and keeps the order otherwise", () => {
    expect(sortGifts([gift("a", 0, true), gift("b", 1), gift("c", 2)]).map((entry) => entry.id)).toEqual(["b", "c", "a"]);
  });
});

describe("gift prices", () => {
  it("formats cents as euros", () => {
    expect(formatGiftPrice(2990)).toMatch(/^29,90\s€$/);
    expect(formatGiftPrice(null)).toBeNull();
  });

  it("reads typed prices", () => {
    expect(parsePriceToCents("29,90")).toBe(2990);
    expect(parsePriceToCents("30 €")).toBe(3000);
    expect(parsePriceToCents("12.5")).toBe(1250);
    expect(parsePriceToCents("")).toBeNull();
    expect(parsePriceToCents("viel")).toBeUndefined();
    expect(parsePriceToCents("-5")).toBeUndefined();
  });
});
