import { NutritionDay } from "../types";
import { addToMealLabel, amountLabel, defaultMeal, DRINK_KINDS, foodKey, foodRef, formatKcal, formatLiters, formatNumber, missingMeal, parseDecimal, quickAmount, macroEnergySplit, scaleValues, waterSegments, canteenPer100 } from "./nutrition";

const emptyDay = (filled: string[] = []) =>
  ({
    meals: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"].map((meal) => ({ entries: filled.includes(meal) ? [{ id: meal }] : [], kcal: 0, meal }))
  }) as unknown as NutritionDay;

describe("nutrition utils", () => {
  it("formats numbers the German way", () => {
    expect(formatNumber(1480)).toBe("1.480");
    expect(formatNumber(78.4, 1)).toBe("78,4");
    expect(formatNumber(-0.4)).toBe("0");
    expect(formatKcal(2099.6)).toBe("2.100");
  });

  it("formats liters", () => {
    expect(formatLiters(1250)).toBe("1,25 l");
    expect(formatLiters(2500)).toBe("2,5 l");
    expect(formatLiters(2000)).toBe("2 l");
    expect(formatLiters(0)).toBe("0 l");
  });

  it("scales the per 100 values to an amount", () => {
    expect(scaleValues({ carbs: 13.8, fat: 0.2, kcal: 52, protein: 0.3 }, 180)).toEqual({ carbs: 24.8, fat: 0.4, kcal: 93.6, protein: 0.5 });
  });

  it("words the add button per meal", () => {
    expect(addToMealLabel("DINNER")).toBe("Zum Abendessen hinzufügen");
    expect(addToMealLabel("SNACK")).toBe("Zu den Snacks hinzufügen");
  });

  it("describes an amount with its portion", () => {
    expect(amountLabel({ amount: 60, portionLabel: null, unit: "G" })).toBe("60 g");
    expect(amountLabel({ amount: 180, portionLabel: "1 Stück", unit: "G" })).toBe("1 Stück, 180 g");
    expect(amountLabel({ amount: 200, portionLabel: null, unit: "ML" })).toBe("200 ml");
  });

  it("refers to a stored food by id and to a new Open Food Facts product by code", () => {
    expect(foodRef({ id: "f1", offCode: null })).toEqual({ foodId: "f1" });
    expect(foodRef({ id: null, offCode: "123" })).toEqual({ offCode: "123" });
    expect(foodKey({ id: null, offCode: "123" })).toBe("off:123");
  });

  it("picks the meal by time of day", () => {
    expect(defaultMeal(new Date(2026, 11, 9, 8))).toBe("BREAKFAST");
    expect(defaultMeal(new Date(2026, 11, 9, 12))).toBe("LUNCH");
    expect(defaultMeal(new Date(2026, 11, 9, 16))).toBe("SNACK");
    expect(defaultMeal(new Date(2026, 11, 9, 19))).toBe("DINNER");
  });

  it("names the last due meal that is still empty", () => {
    expect(missingMeal(emptyDay(["BREAKFAST", "LUNCH"]), new Date(2026, 11, 9, 21))).toBe("DINNER");
    expect(missingMeal(emptyDay(["BREAKFAST", "LUNCH", "DINNER"]), new Date(2026, 11, 9, 21))).toBeNull();
    expect(missingMeal(emptyDay(), new Date(2026, 11, 9, 8))).toBeNull();
  });

  it("fills water segments by share of the goal", () => {
    expect(waterSegments(1250, 2500)).toBe(5);
    expect(waterSegments(0, 2500)).toBe(0);
    expect(waterSegments(9000, 2500)).toBe(10);
  });

  it("knows which drinks have calories", () => {
    expect(DRINK_KINDS.filter((drink) => drink.kcalPer100 > 0).map((drink) => drink.kind)).toEqual(["JUICE", "SODA", "MILK"]);
  });

  it("picks the amount of a quick add", () => {
    const food = { portions: [{ amount: 60, label: "1 Scheibe" }] };
    expect(quickAmount(food, 80, null)).toEqual({ amount: 80, portionLabel: undefined });
    expect(quickAmount(food)).toEqual({ amount: 60, portionLabel: "1 Scheibe" });
    expect(quickAmount({ portions: [] })).toEqual({ amount: 100, portionLabel: undefined });
  });

  it("reads numbers with a decimal comma", () => {
    expect(parseDecimal("12,5")).toBe(12.5);
    expect(parseDecimal(" 3.2 ")).toBe(3.2);
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("abc")).toBeNull();
  });

  it("uses canteen values only when they are given per 100 g with kcal", () => {
    const base = { carbohydrates: 20, energyKcal: 150, energyKj: null, fat: 5, per: "100 g", protein: 8, saturatedFat: null, salt: null, sugar: null };
    expect(canteenPer100(base)).toEqual({ carbs: 20, fat: 5, kcal: 150, protein: 8 });
    expect(canteenPer100({ ...base, per: "Portion" })).toBeNull();
    expect(canteenPer100({ ...base, energyKcal: null })).toBeNull();
    expect(canteenPer100(null)).toBeNull();
  });

  it("splits the energy between the macros so it adds up to 100", () => {
    expect(macroEnergySplit({ carbs: 250, fat: 70, protein: 110 })).toEqual({ carbs: 48, fat: 31, protein: 21 });
    expect(macroEnergySplit({ carbs: 0, fat: 0, protein: 0 })).toEqual({ carbs: 0, fat: 0, protein: 0 });
  });
});
