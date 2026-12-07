import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { CreateTodoInput, todosApi, UpdateTodoInput } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { Todo } from "../types";
import { localDateTimeWithOffset, shiftTodoToTomorrow } from "../utils/todoDates";

type Snapshot = { previousTodos?: Todo[] };

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

/**
 * All todo mutations shared by Home and the todo list. Updates the ["todos", userId] cache
 * optimistically so rows react instantly, and rolls back if the request fails.
 */
export function useTodoActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const queryKey = ["todos", userId] as const;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["todos"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const patchCache = async (id: string, patch: (todo: Todo) => Todo | null): Promise<Snapshot> => {
    await queryClient.cancelQueries({ queryKey });
    const previousTodos = queryClient.getQueryData<Todo[]>(queryKey);
    queryClient.setQueryData<Todo[]>(queryKey, (current) =>
      current?.flatMap((item) => {
        if (item.id !== id) return [item];
        const next = patch(item);
        return next ? [next] : [];
      })
    );
    return { previousTodos };
  };

  const rollback = (context?: Snapshot) => {
    if (context?.previousTodos) queryClient.setQueryData(queryKey, context.previousTodos);
  };

  const toggle = useMutation<Todo, Error, Todo, Snapshot>({
    mutationFn: (todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onError: (error, _todo, context) => {
      rollback(context);
      Alert.alert("Todo konnte nicht aktualisiert werden", errorMessage(error));
    },
    onMutate: (todo) => {
      const status = todo.status === "DONE" ? "OPEN" : "DONE";
      const completedAt = status === "DONE" ? new Date().toISOString() : null;
      return patchCache(todo.id, (item) => ({ ...item, completedAt, status }));
    },
    onSettled: refresh
  });

  const update = useMutation<Todo, Error, { input: UpdateTodoInput; todo: Todo }, Snapshot>({
    mutationFn: ({ input, todo }) => todosApi.update(token, todo.id, input),
    onError: (error, _vars, context) => {
      rollback(context);
      Alert.alert("Todo konnte nicht gespeichert werden", errorMessage(error));
    },
    onMutate: ({ input, todo }) =>
      patchCache(todo.id, (item) => ({
        ...item,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.priorityLane !== undefined ? { priorityLane: input.priorityLane } : {}),
        ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
        ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
        ...(input.reminderAt !== undefined ? { reminderAt: input.reminderAt } : {}),
        ...(input.reminderEnabled !== undefined ? { reminderEnabled: input.reminderEnabled } : {})
      })),
    onSettled: refresh
  });

  const remove = useMutation<{ success: true }, Error, Todo, Snapshot>({
    mutationFn: (todo) => todosApi.remove(token, todo.id),
    onError: (error, _todo, context) => {
      rollback(context);
      Alert.alert("Todo konnte nicht gelöscht werden", errorMessage(error));
    },
    onMutate: (todo) => patchCache(todo.id, () => null),
    onSettled: refresh
  });

  const create = useMutation<Todo, Error, CreateTodoInput>({
    mutationFn: (input) => todosApi.create(token, input),
    onError: (error) => Alert.alert("Todo konnte nicht erstellt werden", errorMessage(error)),
    onSettled: refresh
  });

  // Turns a device calendar entry into a real todo. The new todo goes into the cache right away,
  // so the calendar entry disappears and the detail sheet can switch to the todo in the same moment.
  const takeOver = useMutation<Todo, Error, Todo>({
    mutationFn: (todo) =>
      todosApi.create(token, {
        description: todo.description?.trim() || undefined,
        endAt: todo.endAt ? localDateTimeWithOffset(new Date(todo.endAt)) : undefined,
        externalKey: todo.externalKey ?? undefined,
        priorityLane: todo.priorityLane,
        startAt: todo.startAt ? localDateTimeWithOffset(new Date(todo.startAt)) : undefined,
        title: todo.title
      }),
    onError: (error) => Alert.alert("Termin konnte nicht übernommen werden", errorMessage(error)),
    onSettled: refresh,
    onSuccess: (created) =>
      queryClient.setQueryData<Todo[]>(queryKey, (current) =>
        current ? [...current.filter((item) => item.id !== created.id), created] : current
      )
  });

  // Entries from the device calendar are read-only and have no backend id, so no mutation may touch them.
  const editable = (todo: Todo) => !todo.source;

  return {
    create: (input: CreateTodoInput, onSuccess?: () => void) => create.mutate(input, { onSuccess: () => onSuccess?.() }),
    creating: create.isPending,
    /** Asks for confirmation first; `onDeleted` runs right after the user confirms. */
    confirmRemove: (todo: Todo, onDeleted?: () => void) =>
      editable(todo) &&
      Alert.alert("Todo löschen?", `„${todo.title}“ wird endgültig gelöscht.`, [
        { style: "cancel", text: "Abbrechen" },
        {
          onPress: () => {
            onDeleted?.();
            remove.mutate(todo);
          },
          style: "destructive",
          text: "Löschen"
        }
      ]),
    /** Device calendar entries only. `onCreated` gets the new todo, e.g. to open it for editing. */
    takeOver: (todo: Todo, onCreated?: (created: Todo) => void) =>
      Boolean(todo.source) && takeOver.mutate(todo, { onSuccess: (created) => onCreated?.(created) }),
    takingOver: takeOver.isPending,
    moveToTomorrow: (todo: Todo) => editable(todo) && update.mutate({ input: shiftTodoToTomorrow(todo), todo }),
    toggle: (todo: Todo) => editable(todo) && toggle.mutate(todo),
    update: (todo: Todo, input: UpdateTodoInput) => editable(todo) && update.mutate({ input, todo })
  };
}
