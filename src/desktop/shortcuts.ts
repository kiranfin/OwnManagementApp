/** What a keyboard shortcut of the Windows app asks for. */
export type Command =
  | { type: "back" | "newNote" | "newTodo" | "refresh" | "search" | "settings" | "toggleSidebar" }
  /** `index` 0 is Heute, then the modules in the order of the sidebar. */
  | { index: number; type: "go" };

export type KeyPress = Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "shiftKey">;

const CTRL_KEYS: Record<string, Exclude<Command, { index: number }>["type"]> = {
  ",": "settings",
  b: "toggleSidebar",
  k: "search",
  n: "newTodo",
  r: "refresh"
};

/** Strg 1 to Strg 4. */
const GO_KEYS = ["1", "2", "3", "4"];

export function commandFor({ altKey, ctrlKey, key, shiftKey }: KeyPress): Command | null {
  if (key === "F5") return { type: "refresh" };
  if (altKey) return !ctrlKey && key === "ArrowLeft" ? { type: "back" } : null;
  if (!ctrlKey) return null;

  const letter = key.toLowerCase();
  if (shiftKey) return letter === "n" ? { type: "newNote" } : null;
  if (GO_KEYS.includes(key)) return { index: GO_KEYS.indexOf(key), type: "go" };
  return CTRL_KEYS[letter] ? { type: CTRL_KEYS[letter] } : null;
}
