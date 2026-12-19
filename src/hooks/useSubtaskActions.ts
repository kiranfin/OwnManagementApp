import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { todosApi } from "../api/todos.api";
import { createTempId, isTempId } from "../offline/tempId";
import { useAuthStore } from "../store/auth.store";
import { Todo, TodoSubtask } from "../types";
import { userErrorMessage } from "../utils/errors";
import { moveSubtask, orderSubtasks, patchSubtask, subtasksOf } from "../utils/subtasks";
import { patchTodoSubtasks } from "../utils/todoCache";

/**
 * The checklist of one saved todo: add, tick, rename, remove and reorder. Every change shows in the cached todo list
 * at once and is rolled back with an alert when the request fails. (A todo that is still being created keeps its
 * subtask titles in the form and sends them with the create.)
 */
export function useSubtaskActions(todoId: string) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const queryKey = ["todos", userId] as const;

  const change = (update: (subtasks: TodoSubtask[]) => TodoSubtask[]) =>
    queryClient.setQueryData<Todo[]>(queryKey, (current) => current && patchTodoSubtasks(current, todoId, update));

  const current = () => subtasksOf(queryClient.getQueryData<Todo[]>(queryKey)?.find((todo) => todo.id === todoId) ?? {});

  /** Runs the optimistic change, then the request. A failure puts the earlier list back. */
  const run = async (optimistic: (subtasks: TodoSubtask[]) => TodoSubtask[], request: () => Promise<void>, failure: string) => {
    await queryClient.cancelQueries({ queryKey });
    const previous = current();
    change(optimistic);

    try {
      await request();
    } catch (error) {
      change(() => previous);
      showAlert(failure, userErrorMessage(error));
    }
  };

  return {
    add: (title: string) => {
      const clean = title.trim();
      if (!clean) return Promise.resolve();
      const tempId = createTempId();

      return run(
        (subtasks) => [...subtasks, { done: false, id: tempId, position: subtasks.length, title: clean }],
        async () => {
          const saved = await todosApi.addSubtask(token, todoId, clean);
          change((subtasks) => subtasks.map((subtask) => (subtask.id === tempId ? saved : subtask)));
        },
        "Unteraufgabe konnte nicht hinzugefügt werden"
      );
    },
    remove: (subtask: TodoSubtask) =>
      run(
        (subtasks) => subtasks.filter((entry) => entry.id !== subtask.id),
        async () => {
          if (!isTempId(subtask.id)) await todosApi.removeSubtask(token, subtask.id);
        },
        "Unteraufgabe konnte nicht gelöscht werden"
      ),
    /** Moves one place up (-1) or down (+1). The new order is sent for the whole list. */
    move: (subtask: TodoSubtask, direction: -1 | 1) => {
      const moved = moveSubtask(current(), subtask.id, direction);
      if (moved === current() || moved.some((entry) => isTempId(entry.id))) return Promise.resolve();

      return run(
        () => moved,
        async () => {
          const saved = await todosApi.reorderSubtasks(token, todoId, moved.map((entry) => entry.id));
          change(() => orderSubtasks(saved));
        },
        "Reihenfolge konnte nicht gespeichert werden"
      );
    },
    rename: (subtask: TodoSubtask, title: string) => {
      const clean = title.trim();
      if (!clean || clean === subtask.title || isTempId(subtask.id)) return Promise.resolve();

      return run(
        (subtasks) => patchSubtask(subtasks, subtask.id, { title: clean }),
        async () => {
          await todosApi.updateSubtask(token, subtask.id, { title: clean });
        },
        "Unteraufgabe konnte nicht gespeichert werden"
      );
    },
    toggle: (subtask: TodoSubtask) => {
      if (isTempId(subtask.id)) return Promise.resolve();
      const done = !subtask.done;

      return run(
        (subtasks) => patchSubtask(subtasks, subtask.id, { done }),
        async () => {
          await todosApi.updateSubtask(token, subtask.id, { done });
        },
        "Unteraufgabe konnte nicht aktualisiert werden"
      );
    }
  };
}
