import { EntryInput, EntryPatch, WaterInput } from "../api/nutrition.api";
import { BrushingInput, SleepNightInput } from "../types";

/**
 * One Health change that waits for a connection. The types match `nutritionApi`, so replaying is a single
 * call. A food or drink created offline uses its `clientId` as id in the cache until it was sent.
 */
export type NutritionOp =
  | { input: EntryInput; type: "createEntry" }
  | { entryId: string; patch: EntryPatch; type: "updateEntry" }
  | { entryId: string; type: "removeEntry" }
  | { input: WaterInput; type: "addWater" }
  | { type: "removeWater"; waterId: string }
  | { day: string; input: SleepNightInput; type: "putSleep" }
  | { day: string; type: "removeSleep" }
  | { input: BrushingInput; type: "addBrushing" }
  | { brushingId: string; type: "removeBrushing" };

function touchesEntry(op: NutritionOp, entryId: string) {
  if (op.type === "createEntry") return op.input.clientId === entryId;
  return (op.type === "updateEntry" || op.type === "removeEntry") && op.entryId === entryId;
}

function addUpdate(ops: NutritionOp[], op: Extract<NutritionOp, { type: "updateEntry" }>) {
  const createIndex = ops.findIndex((entry) => entry.type === "createEntry" && entry.input.clientId === op.entryId);
  const create = ops[createIndex];

  // An entry that was never sent simply gets the new values.
  if (create?.type === "createEntry") {
    return ops.map((entry, index) => (index === createIndex ? { ...create, input: { ...create.input, ...op.patch } } : entry));
  }

  const updateIndex = ops.findIndex((entry) => entry.type === "updateEntry" && entry.entryId === op.entryId);
  const update = ops[updateIndex];
  if (update?.type === "updateEntry") {
    return ops.map((entry, index) => (index === updateIndex ? { ...update, patch: { ...update.patch, ...op.patch } } : entry));
  }

  return [...ops, op];
}

function addRemove(ops: NutritionOp[], op: Extract<NutritionOp, { type: "removeEntry" }>) {
  const hasCreate = ops.some((entry) => entry.type === "createEntry" && entry.input.clientId === op.entryId);
  // An entry that was never sent leaves no trace. Otherwise the updates before the delete are moot.
  const kept = ops.filter((entry) => !touchesEntry(entry, op.entryId));
  return hasCreate ? kept : [...kept, op];
}

function addWaterRemoval(ops: NutritionOp[], op: Extract<NutritionOp, { type: "removeWater" }>) {
  const hasAdd = ops.some((entry) => entry.type === "addWater" && entry.input.clientId === op.waterId);
  return hasAdd ? ops.filter((entry) => !(entry.type === "addWater" && entry.input.clientId === op.waterId)) : [...ops, op];
}

const isAddBrushing = (op: NutritionOp, clientId: string) => op.type === "addBrushing" && op.input.clientId === clientId;

/** A later read of the same brushing takes the place of the waiting one, so it stays before a waiting removal. */
function addBrushing(ops: NutritionOp[], op: Extract<NutritionOp, { type: "addBrushing" }>) {
  const waiting = ops.some((entry) => isAddBrushing(entry, op.input.clientId));
  return waiting ? ops.map((entry) => (isAddBrushing(entry, op.input.clientId) ? op : entry)) : [...ops, op];
}

/**
 * A typed entry that was never sent leaves no trace. A session of the brush is still sent and removed after it: the
 * backend has to keep the marker, or the brush would bring the session back.
 */
function addBrushingRemoval(ops: NutritionOp[], op: Extract<NutritionOp, { type: "removeBrushing" }>) {
  const unsentManual = ops.some((entry) => entry.type === "addBrushing" && entry.input.clientId === op.brushingId && entry.input.source === "MANUAL");
  return unsentManual ? ops.filter((entry) => !isAddBrushing(entry, op.brushingId)) : [...ops, op];
}

function sleepDay(op: NutritionOp) {
  return op.type === "putSleep" || op.type === "removeSleep" ? op.day : null;
}

/**
 * A night is one record per day, so the newest change of a day replaces the older ones. An estimate never replaces a
 * waiting correction (the backend would refuse it as well), and a removal of a night that was never sent leaves nothing.
 */
function addSleep(ops: NutritionOp[], op: Extract<NutritionOp, { type: "putSleep" | "removeSleep" }>) {
  const waiting = ops.find((entry) => entry.type === "putSleep" && entry.day === op.day);
  const waitingIsCorrection = waiting?.type === "putSleep" && waiting.input.corrected === true;
  if (op.type === "putSleep" && waitingIsCorrection && op.input.corrected !== true) return ops;
  return [...ops.filter((entry) => sleepDay(entry) !== op.day), op];
}

/** Adds an operation to the queue and folds it into earlier ones where that gives the same result. */
export function enqueueNutritionOp(ops: NutritionOp[], op: NutritionOp): NutritionOp[] {
  if (op.type === "updateEntry") return addUpdate(ops, op);
  if (op.type === "removeEntry") return addRemove(ops, op);
  if (op.type === "removeWater") return addWaterRemoval(ops, op);
  if (op.type === "putSleep" || op.type === "removeSleep") return addSleep(ops, op);
  if (op.type === "addBrushing") return addBrushing(ops, op);
  if (op.type === "removeBrushing") return addBrushingRemoval(ops, op);
  return [...ops, op];
}

/** After a create succeeded: later operations on the temporary id now point at the real one. */
export function remapNutritionId(ops: NutritionOp[], tempId: string, realId: string): NutritionOp[] {
  return ops.map((op) => {
    if ((op.type === "updateEntry" || op.type === "removeEntry") && op.entryId === tempId) return { ...op, entryId: realId };
    if (op.type === "removeWater" && op.waterId === tempId) return { ...op, waterId: realId };
    if (op.type === "removeBrushing" && op.brushingId === tempId) return { ...op, brushingId: realId };
    return op;
  });
}
