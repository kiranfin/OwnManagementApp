import { Birthday, GiftIdea } from "../types";

/** The gift ideas of a person (old caches have none). */
export function giftsOf(birthday: Pick<Birthday, "giftIdeas">): GiftIdea[] {
  return birthday.giftIdeas ?? [];
}

/** Ideas that are not bought yet. */
export function openGifts(birthday: Pick<Birthday, "giftIdeas">): GiftIdea[] {
  return giftsOf(birthday).filter((gift) => !gift.done);
}

export function openGiftCount(birthday: Pick<Birthday, "giftIdeas">): number {
  return openGifts(birthday).length;
}

/** "2 Ideen" for the list row, null without open ideas. */
export function giftCountLabel(birthday: Pick<Birthday, "giftIdeas">): string | null {
  const count = openGiftCount(birthday);

  return count === 0 ? null : `${count} ${count === 1 ? "Idee" : "Ideen"}`;
}

/** "29,90 €" from cents, null without a price. */
export function formatGiftPrice(priceCents: number | null): string | null {
  if (priceCents === null) return null;

  return (priceCents / 100).toLocaleString("de-DE", { currency: "EUR", style: "currency" });
}

/** Reads "29,90", "29.90 €" or "30" as cents. Empty text is null (no price), text that is no price is undefined. */
export function parsePriceToCents(text: string): number | null | undefined {
  const clean = text.replace(/[€\s]/g, "").replace(",", ".");
  if (!clean) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return undefined;

  return Math.round(Number(clean) * 100);
}

/** Open ideas first, then the bought ones, each in the order the user added them. */
export function sortGifts(gifts: GiftIdea[]): GiftIdea[] {
  return [...gifts].sort((a, b) => Number(a.done) - Number(b.done) || a.position - b.position);
}
