import { CanteenDay, CanteenMeal } from "../../types";
import { buildCanteenView, shortMealName } from "./canteen";

const NOW = new Date(2026, 11, 7, 9, 0, 0);

function meal(id: string, patch: Partial<CanteenMeal> = {}): CanteenMeal {
  return {
    additives: [],
    allergens: [],
    category: "Hauptgericht",
    diet: null,
    id,
    imageUrl: null,
    labels: [],
    name: id,
    nutrition: null,
    prices: { employees: 5, guests: 6, students: 3.9, unit: null },
    subcategory: null,
    ...patch
  };
}

function day(categories: CanteenDay["categories"], patch: Partial<CanteenDay> = {}): CanteenDay {
  return { categories, closed: false, date: "2026-12-07", fetchedAt: "2026-12-07T08:00:00Z", locationId: 2, locationName: "Mensa Vaihingen", ...patch };
}

describe("buildCanteenView", () => {
  const menu = day([
    { meals: [meal("Linsen Dal mit Reis", { diet: "vegan", imageUrl: "https://example.org/dal.jpg" }), meal("Schnitzel", { labels: ["Schwein"] })], name: "Hauptgericht" },
    { meals: [meal("Salatbar", { diet: "vegan", prices: { employees: 1, guests: 1, students: 0.9, unit: "100 g" } })], name: "Salat" }
  ]);

  it("lists the main dishes before the sides with price and diet tag", () => {
    const view = buildCanteenView(menu, "students", NOW);
    expect(view?.place).toBe("Mensa Vaihingen");
    expect(view?.dateLabel).toBe("Heute");
    expect(view?.meals.map((entry) => entry.name)).toEqual(["Linsen Dal mit Reis", "Schnitzel", "Salatbar"]);
    expect(view?.meals[0]).toMatchObject({ diet: { label: "vegan", tone: "green" }, imageUrl: "https://example.org/dal.jpg", price: "3,90 €" });
    expect(view?.meals[1].diet).toEqual({ label: "Schwein", tone: "plain" });
  });

  it("writes the price of buffet items by weight and uses the chosen price group", () => {
    expect(buildCanteenView(menu, "students", NOW)?.meals[2].price).toBe("je 100 g 0,90 €");
    expect(buildCanteenView(menu, "guests", NOW)?.meals[0].price).toBe("6,00 €");
  });

  it("only keeps photos that can be loaded by link", () => {
    const local = day([{ meals: [meal("A", { imageUrl: "/files/a.jpg" })], name: "Hauptgericht" }]);
    expect(buildCanteenView(local, "students", NOW)?.meals[0].imageUrl).toBeNull();
  });

  it("names tomorrow and a later weekday", () => {
    expect(buildCanteenView({ ...menu, date: "2026-12-08" }, "students", NOW)?.dateLabel).toBe("Morgen");
    expect(buildCanteenView({ ...menu, date: "2026-12-10" }, "students", NOW)?.dateLabel).toBe("Donnerstag");
  });

  it("is null when closed, empty or missing", () => {
    expect(buildCanteenView(null, "students", NOW)).toBeNull();
    expect(buildCanteenView({ ...menu, closed: true }, "students", NOW)).toBeNull();
    expect(buildCanteenView(day([]), "students", NOW)).toBeNull();
  });
});

describe("shortMealName", () => {
  it("keeps the first two words", () => {
    expect(shortMealName("Linsen Dal mit Reis")).toBe("Linsen Dal");
    expect(shortMealName("Salatbar")).toBe("Salatbar");
  });
});
