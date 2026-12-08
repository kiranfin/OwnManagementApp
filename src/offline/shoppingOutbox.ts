import { ShoppingItemInput, ShoppingItemPatch } from "../api/shopping.api";

/**
 * One change of Einkauf that is waiting for a connection. The types match `shoppingApi`, so
 * replaying an operation is a single call. Lists (markets) are not part of this, they need a connection.
 */
export type ShoppingOp =
  | { input: ShoppingItemInput; listId: string; tempId: string; type: "create" }
  | { itemId: string; patch: ShoppingItemPatch; type: "update" }
  | { itemId: string; type: "remove" }
  | { listId: string; onlyChecked: boolean; type: "clear" }
  | { items: ShoppingItemInput[]; listId: string; type: "restore" };

const TEMP_ID_PREFIX = "temp-";

/** Id of an item that only exists on this device until its `create` was sent. */
export function createTempId() {
  return `${TEMP_ID_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isTempId(id: string) {
  return id.startsWith(TEMP_ID_PREFIX);
}

function definedEntries<T extends object>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;
}

/** Applies an item patch to the input of a pending `create`. A `null` note or quantity clears the field. */
function patchInput(input: ShoppingItemInput, patch: ShoppingItemPatch): ShoppingItemInput {
  const { checked, marked, name, note, quantity } = patch;
  const next: ShoppingItemInput = { ...input, ...definedEntries({ checked, marked, name }) };
  if (note !== undefined) next.note = note ?? undefined;
  if (quantity !== undefined) next.quantity = quantity ?? undefined;
  return next;
}

function touchesItem(op: ShoppingOp, itemId: string) {
  if (op.type === "create") return op.tempId === itemId;
  return (op.type === "update" || op.type === "remove") && op.itemId === itemId;
}

/** Operations that can change many items at once, nothing is merged across them. */
function isBarrier(op: ShoppingOp) {
  return op.type === "clear" || op.type === "restore";
}

function addUpdate(ops: ShoppingOp[], op: Extract<ShoppingOp, { type: "update" }>) {
  const createIndex = ops.findIndex((entry) => entry.type === "create" && entry.tempId === op.itemId);
  const create = ops[createIndex];

  if (create?.type === "create") {
    const listId = op.patch.shoppingListId ?? create.listId;
    return ops.map((entry, index) => (index === createIndex ? { ...create, input: patchInput(create.input, op.patch), listId } : entry));
  }

  for (let index = ops.length - 1; index >= 0; index -= 1) {
    const entry = ops[index];
    if (isBarrier(entry)) break;
    if (!touchesItem(entry, op.itemId)) continue;
    if (entry.type !== "update") break;
    return ops.map((candidate, position) => (position === index ? { ...entry, patch: { ...entry.patch, ...op.patch } } : candidate));
  }

  return [...ops, op];
}

function addRemove(ops: ShoppingOp[], op: Extract<ShoppingOp, { type: "remove" }>) {
  const hasCreate = ops.some((entry) => entry.type === "create" && entry.tempId === op.itemId);
  // An item that was never sent leaves no trace. Otherwise the updates before the delete are moot.
  const kept = ops.filter((entry) => !touchesItem(entry, op.itemId) || (entry.type !== "update" && entry.type !== "create"));
  return hasCreate ? kept : [...kept, op];
}

/** Adds an operation to the queue and folds it into earlier ones where that gives the same result. */
export function enqueueOp(ops: ShoppingOp[], op: ShoppingOp): ShoppingOp[] {
  if (op.type === "update") return addUpdate(ops, op);
  if (op.type === "remove") return addRemove(ops, op);
  return [...ops, op];
}

/** After a `create` succeeded: later operations on the temporary item now point at the real one. */
export function remapTempId(ops: ShoppingOp[], tempId: string, realId: string): ShoppingOp[] {
  return ops.map((op) => ((op.type === "update" || op.type === "remove") && op.itemId === tempId ? { ...op, itemId: realId } : op));
}
