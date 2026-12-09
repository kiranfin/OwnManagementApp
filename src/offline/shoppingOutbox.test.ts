import { enqueueOp, remapTempId, ShoppingOp } from "./shoppingOutbox";
import { createTempId, isTempId } from "./tempId";

const create: ShoppingOp = { input: { name: "Milch", quantity: "2" }, listId: "l1", tempId: "temp-1", type: "create" };

describe("enqueueOp", () => {
  it("keeps independent operations in order", () => {
    const ops = [create, { itemId: "a", patch: { checked: true }, type: "update" } as const, { itemId: "b", type: "remove" } as const];

    expect(ops.reduce<ShoppingOp[]>((queue, op) => enqueueOp(queue, op), [])).toEqual(ops);
  });

  it("folds an update of a new item into its create", () => {
    const ops = enqueueOp([create], { itemId: "temp-1", patch: { name: "Hafermilch", note: "bio", quantity: null }, type: "update" });

    expect(ops).toEqual([{ ...create, input: { name: "Hafermilch", note: "bio", quantity: undefined } }]);
  });

  it("moves a new item to another market through its create", () => {
    const ops = enqueueOp([create], { itemId: "temp-1", patch: { shoppingListId: "l2" }, type: "update" });

    expect(ops).toEqual([{ ...create, listId: "l2" }]);
  });

  it("drops the create and later operations when a new item is deleted", () => {
    const other: ShoppingOp = { itemId: "a", patch: { checked: true }, type: "update" };
    const ops = enqueueOp([create, other], { itemId: "temp-1", type: "remove" });

    expect(ops).toEqual([other]);
  });

  it("merges consecutive updates of one item", () => {
    const first: ShoppingOp = { itemId: "a", patch: { checked: true, name: "Brot" }, type: "update" };
    const ops = enqueueOp([first], { itemId: "a", patch: { checked: false }, type: "update" });

    expect(ops).toEqual([{ itemId: "a", patch: { checked: false, name: "Brot" }, type: "update" }]);
  });

  it("merges an update across operations on other items", () => {
    const first: ShoppingOp = { itemId: "a", patch: { checked: true }, type: "update" };
    const between: ShoppingOp = { itemId: "b", patch: { checked: true }, type: "update" };
    const ops = enqueueOp([first, between], { itemId: "a", patch: { marked: true }, type: "update" });

    expect(ops).toEqual([{ itemId: "a", patch: { checked: true, marked: true }, type: "update" }, between]);
  });

  it("does not merge an update across a clear", () => {
    const first: ShoppingOp = { itemId: "a", patch: { checked: true }, type: "update" };
    const clear: ShoppingOp = { listId: "l1", onlyChecked: true, type: "clear" };
    const next: ShoppingOp = { itemId: "a", patch: { checked: false }, type: "update" };

    expect(enqueueOp([first, clear], next)).toEqual([first, clear, next]);
  });

  it("replaces earlier updates of a deleted item by the delete", () => {
    const update: ShoppingOp = { itemId: "a", patch: { checked: true }, type: "update" };
    const remove: ShoppingOp = { itemId: "a", type: "remove" };

    expect(enqueueOp([update], remove)).toEqual([remove]);
  });
});

describe("remapTempId", () => {
  it("points later operations at the real id", () => {
    const ops: ShoppingOp[] = [
      { itemId: "temp-1", patch: { checked: true }, type: "update" },
      { itemId: "temp-2", type: "remove" },
      { listId: "l1", onlyChecked: false, type: "clear" }
    ];

    expect(remapTempId(ops, "temp-1", "real-1")).toEqual([
      { itemId: "real-1", patch: { checked: true }, type: "update" },
      { itemId: "temp-2", type: "remove" },
      { listId: "l1", onlyChecked: false, type: "clear" }
    ]);
  });
});

describe("temp ids", () => {
  it("recognizes the ids it creates", () => {
    expect(isTempId(createTempId())).toBe(true);
    expect(isTempId("0b7c2e1e-uuid")).toBe(false);
  });
});
