import { QueryClient } from "@tanstack/react-query";
import { todosApi } from "../api/todos.api";
import { detailFormToCreate, quickTodoForm } from "../components/todos/todoForm";
import { useAuthStore } from "../store/auth.store";
import { userErrorMessage } from "../utils/errors";

/**
 * Creates a todo from one typed line ("Müll rausbringen morgen 18 Uhr"). Resolves with a message for the user when that
 * failed, the quick entry keeps the text then.
 */
export async function createQuickTodo(text: string, queryClient: QueryClient): Promise<string | null> {
  const { accessToken, user } = useAuthStore.getState();
  if (!accessToken) return "Nicht angemeldet. Öffne OwnManagement und melde dich an.";

  try {
    await todosApi.create(accessToken, detailFormToCreate(quickTodoForm(text, "MAIN")));
  } catch (error) {
    console.warn("Schnelleingabe konnte kein Todo anlegen", error);
    return userErrorMessage(error);
  }
  // Not awaited: the quick entry only waits for the save, not for the lists to load again.
  void queryClient.invalidateQueries({ queryKey: ["todos", user?.id] });
  void queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  return null;
}
