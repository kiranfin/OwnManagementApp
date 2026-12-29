/** What the quick entry window and the main window send each other. */
export const QUICK_LABEL = "quick";
export const MAIN_LABEL = "main";
export const QUICK_TODO_EVENT = "quick-todo";
export const QUICK_RESULT_EVENT = "quick-todo-result";

export type QuickTodo = { id: number; text: string };

/** `error` is null when the todo was saved. */
export type QuickTodoResult = { error: string | null; id: number };
