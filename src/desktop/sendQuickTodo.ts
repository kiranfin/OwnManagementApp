import { emitTo, listen } from "@tauri-apps/api/event";
import { MAIN_LABEL, QUICK_RESULT_EVENT, QUICK_TODO_EVENT, QuickTodoResult } from "./quickEntryEvents";

/** The main window answers after its request, which has a timeout of its own. */
const ANSWER_TIMEOUT_MS = 30_000;

/** Lets the main window create the todo. Resolves with the error to show, or null when it was saved. */
export async function sendQuickTodo(text: string): Promise<string | null> {
  const id = Date.now();
  let answer: (error: string | null) => void = () => undefined;
  const answered = new Promise<string | null>((resolve) => {
    answer = resolve;
  });
  const stop = await listen<QuickTodoResult>(QUICK_RESULT_EVENT, ({ payload }) => {
    if (payload.id === id) answer(payload.error);
  });
  const timeout = setTimeout(() => answer("OwnManagement antwortet nicht."), ANSWER_TIMEOUT_MS);

  try {
    await emitTo(MAIN_LABEL, QUICK_TODO_EVENT, { id, text });
    return await answered;
  } finally {
    clearTimeout(timeout);
    stop();
  }
}
