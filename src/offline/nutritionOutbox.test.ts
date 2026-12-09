import { EntryInput, WaterInput } from "../api/nutrition.api";
import { enqueueNutritionOp, NutritionOp, remapNutritionId } from "./nutritionOutbox";

const entry = (clientId: string, amount = 100): EntryInput => ({ amount, clientId, day: "2026-12-09", foodId: "f1", meal: "BREAKFAST" });
const create = (clientId: string, amount?: number): NutritionOp => ({ input: entry(clientId, amount), type: "createEntry" });
const water = (clientId: string): WaterInput => ({ clientId, day: "2026-12-09", kind: "WATER", ml: 250 });

describe("nutrition outbox", () => {
  it("folds an update of an unsent entry into its create", () => {
    const ops = enqueueNutritionOp([create("temp-1")], { entryId: "temp-1", patch: { amount: 150, meal: "DINNER" }, type: "updateEntry" });

    expect(ops).toEqual([{ input: { ...entry("temp-1", 150), meal: "DINNER" }, type: "createEntry" }]);
  });

  it("merges two updates of the same entry", () => {
    const first = enqueueNutritionOp([], { entryId: "e1", patch: { amount: 50 }, type: "updateEntry" });
    const ops = enqueueNutritionOp(first, { entryId: "e1", patch: { meal: "SNACK" }, type: "updateEntry" });

    expect(ops).toEqual([{ entryId: "e1", patch: { amount: 50, meal: "SNACK" }, type: "updateEntry" }]);
  });

  it("lets a create and a remove of an unsent entry cancel out, with its updates", () => {
    let ops = enqueueNutritionOp([], create("temp-1"));
    ops = enqueueNutritionOp(ops, create("temp-2"));
    ops = enqueueNutritionOp(ops, { entryId: "temp-1", patch: { amount: 5 }, type: "updateEntry" });
    ops = enqueueNutritionOp(ops, { entryId: "temp-1", type: "removeEntry" });

    expect(ops).toEqual([create("temp-2")]);
  });

  it("drops the updates before a remove of a sent entry", () => {
    let ops = enqueueNutritionOp([], { entryId: "e1", patch: { amount: 5 }, type: "updateEntry" });
    ops = enqueueNutritionOp(ops, { entryId: "e1", type: "removeEntry" });

    expect(ops).toEqual([{ entryId: "e1", type: "removeEntry" }]);
  });

  it("cancels an unsent water entry when it is removed again", () => {
    const added = enqueueNutritionOp([], { input: water("temp-w"), type: "addWater" });

    expect(enqueueNutritionOp(added, { type: "removeWater", waterId: "temp-w" })).toEqual([]);
    expect(enqueueNutritionOp(added, { type: "removeWater", waterId: "w9" })).toHaveLength(2);
  });

  it("points waiting operations at the real id after a create was sent", () => {
    const ops: NutritionOp[] = [
      { entryId: "temp-1", patch: { amount: 5 }, type: "updateEntry" },
      { entryId: "temp-1", type: "removeEntry" },
      { type: "removeWater", waterId: "temp-1" },
      { entryId: "other", type: "removeEntry" }
    ];

    expect(remapNutritionId(ops, "temp-1", "real-1")).toEqual([
      { entryId: "real-1", patch: { amount: 5 }, type: "updateEntry" },
      { entryId: "real-1", type: "removeEntry" },
      { type: "removeWater", waterId: "real-1" },
      { entryId: "other", type: "removeEntry" }
    ]);
  });
});
