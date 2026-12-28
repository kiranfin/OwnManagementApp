import { commandFor, KeyPress } from "./shortcuts";

const press = (key: string, modifiers: Partial<KeyPress> = {}) => commandFor({ altKey: false, ctrlKey: false, shiftKey: false, key, ...modifiers });

it("reads the shortcuts of the app", () => {
  expect(press("k", { ctrlKey: true })).toEqual({ type: "search" });
  expect(press("n", { ctrlKey: true })).toEqual({ type: "newTodo" });
  expect(press("N", { ctrlKey: true, shiftKey: true })).toEqual({ type: "newNote" });
  expect(press("r", { ctrlKey: true })).toEqual({ type: "refresh" });
  expect(press("F5")).toEqual({ type: "refresh" });
  expect(press("ArrowLeft", { altKey: true })).toEqual({ type: "back" });
  expect(press("3", { ctrlKey: true })).toEqual({ index: 2, type: "go" });
});

it("leaves typing and other shortcuts alone", () => {
  expect(press("k")).toBeNull();
  expect(press("c", { ctrlKey: true })).toBeNull();
  expect(press("k", { ctrlKey: true, shiftKey: true })).toBeNull();
  // AltGr reports Strg and Alt together.
  expect(press("n", { altKey: true, ctrlKey: true })).toBeNull();
});
