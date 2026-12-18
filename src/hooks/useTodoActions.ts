import { haptic } from "../utils/haptics";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { CreateTodoInput, todosApi, UpdateTodoInput } from "../api/todos.api";
import { isRepeating } from "../components/todos/recurrence";
import { useAuthStore } from "../store/auth.store";
import { Todo } from "../types";
import { createTempId, isTempId } from "../offline/tempId";
import { userErrorMessage } from "../utils/errors";
import { deleteWithUndo } from "../utils/deleteWithUndo";
import { removeById, replaceById } from "../utils/listCache";
import { applyCompletion, dropFollowUp, optimisticTodo, splitCompletion } from "../utils/todoCache";
import { localDateTimeWithOffset, shiftTodoToTomorrow } from "../utils/todoDates";

type Snapshot = { previousTodos?: Todo[] };

/**
 * All todo mutations shared by Home and the todo list. Updates the ["todos", userId] cache
 * optimistically so rows react instantly, and rolls back if the request fails. The answer of the backend
 * replaces the changed todo, so a change costs one request and no reload of the whole list.
 */
export function useTodoActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const queryKey = ["todos", userId] as const;

  // The list is already right (optimistic copy, then the answer). It is only marked as old for the next visit, and
  // the dashboard, which counts todos on the backend, is reloaded. The device calendar import is not read again.
  const refresh = () => {
    queryClient.invalidateQueries({ exact: true, queryKey, refetchType: "none" });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const applySaved = (saved: Todo, replacedId = saved.id) =>
    queryClient.setQueryData<Todo[]>(queryKey, (current) => (current ? replaceById(current, replacedId, saved) : current));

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

  // Completing a repeating todo answers with the next occurrence (`next`), which goes into the list without a reload.
  // Reopening takes the follow-up the backend deleted out of the list again.
  const toggle = useMutation<Todo, Error, Todo, Snapshot>({
    mutationFn: (todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onError: (error, _todo, context) => {
      rollback(context);
      haptic.error();
      Alert.alert("Todo konnte nicht aktualisiert werden", userErrorMessage(error));
    },
    onMutate: (todo) => {
      const status = todo.status === "DONE" ? "OPEN" : "DONE";
      if (status === "DONE") haptic.light();
      const completedAt = status === "DONE" ? new Date().toISOString() : null;
      return patchCache(todo.id, (item) => ({ ...item, completedAt, status }));
    },
    onSettled: refresh,
    onSuccess: (saved, todo) => {
      if (todo.status === "DONE") {
        queryClient.setQueryData<Todo[]>(queryKey, (current) => current && dropFollowUp(replaceById(current, saved.id, saved), saved));
        return;
      }

      const { completed, next } = splitCompletion(saved as Todo & { next: Todo | null });
      queryClient.setQueryData<Todo[]>(queryKey, (current) => current && applyCompletion(current, completed, next));
    }
  });

  // Skipping one occurrence: the todo is deleted and the next one created. The row goes at once.
  const skip = useMutation<{ next: Todo | null }, Error, Todo, Snapshot>({
    mutationFn: (todo) => todosApi.skip(token, todo.id),
    onError: (error, _todo, context) => {
      rollback(context);
      Alert.alert("Termin konnte nicht übersprungen werden", userErrorMessage(error));
    },
    onMutate: (todo) => patchCache(todo.id, () => null),
    onSettled: refresh,
    onSuccess: ({ next }) => {
      if (next) queryClient.setQueryData<Todo[]>(queryKey, (current) => current && replaceById(current, next.id, next));
    }
  });

  const update = useMutation<Todo, Error, { input: UpdateTodoInput; todo: Todo }, Snapshot>({
    mutationFn: ({ input, todo }) => todosApi.update(token, todo.id, input),
    onError: (error, _vars, context) => {
      rollback(context);
      Alert.alert("Todo konnte nicht gespeichert werden", userErrorMessage(error));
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
    onSettled: refresh,
    onSuccess: (saved) => applySaved(saved)
  });

  // With `series` the open occurrence goes and the finished ones stay as history.
  const remove = useMutation<{ success: true }, Error, { series?: boolean; todo: Todo }, Snapshot>({
    mutationFn: ({ series, todo }) => todosApi.remove(token, todo.id, series),
    onError: (error, _vars, context) => {
      rollback(context);
      haptic.error();
      Alert.alert("Todo konnte nicht gelöscht werden", userErrorMessage(error));
    },
    onMutate: ({ todo }) => {
      haptic.medium();
      return patchCache(todo.id, () => null);
    },
    onSettled: refresh
  });

  // The new todo shows at once with a temporary id, the answer swaps in the saved one. A failed create removes it again.
  const create = useMutation<Todo, Error, CreateTodoInput, { tempId: string }>({
    mutationFn: (input) => todosApi.create(token, input),
    onError: (error, _input, context) => {
      if (context) queryClient.setQueryData<Todo[]>(queryKey, (current) => current && removeById(current, context.tempId));
      Alert.alert("Todo konnte nicht erstellt werden", userErrorMessage(error));
    },
    onMutate: async (input) => {
      const tempId = createTempId();
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Todo[]>(queryKey, (current) => (current ? [...current, optimisticTodo(input, tempId)] : current));
      return { tempId };
    },
    onSettled: refresh,
    onSuccess: (saved, _input, context) => applySaved(saved, context.tempId)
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
    onError: (error) => Alert.alert("Termin konnte nicht übernommen werden", userErrorMessage(error)),
    onSettled: refresh,
    onSuccess: (created) => applySaved(created)
  });

  // Entries from the device calendar are read-only and have no backend id, so no mutation may touch them. A todo whose
  // create is still running has no backend id yet either.
  const editable = (todo: Todo) => !todo.source && !isTempId(todo.id);

  return {
    /** Shows the todo at once; `onCreated` runs right away too, so a form can close without waiting for the backend. */
    create: (input: CreateTodoInput, onCreated?: () => void) => {
      create.mutate(input);
      onCreated?.();
    },
    /**
     * Deletes at once with "Rückgängig" (`onDeleted` runs right away). A repeating todo asks which part to
     * remove first: "Nur diesen Termin" skips to the next occurrence, "Ganze Serie" ends the series.
     */
    removeTodo: (todo: Todo, onDeleted?: () => void) => {
      if (!editable(todo)) return false;

      const confirmed = (action: () => void) => () => {
        onDeleted?.();
        action();
      };

      if (isRepeating(todo)) {
        Alert.alert("Wiederholendes Todo löschen?", `„${todo.title}“ wiederholt sich.`, [
          { style: "cancel", text: "Abbrechen" },
          { onPress: confirmed(() => skip.mutate(todo)), text: "Nur diesen Termin" },
          { onPress: confirmed(() => remove.mutate({ series: true, todo })), style: "destructive", text: "Ganze Serie" }
        ]);
        return true;
      }

      // A single todo needs no question: it goes at once and "Rückgängig" brings it back for a few seconds.
      onDeleted?.();
      void deleteWithUndo<Todo[]>({
        change: (list) => removeById(list, todo.id),
        errorTitle: "Todo konnte nicht gelöscht werden",
        filters: { exact: true, queryKey },
        onSettled: refresh,
        queryClient,
        request: () => todosApi.remove(token, todo.id),
        text: "Todo gelöscht"
      });
      return true;
    },
    /** Device calendar entries only. `onCreated` gets the new todo, e.g. to open it for editing. */
    takeOver: (todo: Todo, onCreated?: (created: Todo) => void) =>
      Boolean(todo.source) && takeOver.mutate(todo, { onSuccess: (created) => onCreated?.(created) }),
    takingOver: takeOver.isPending,
    moveToTomorrow: (todo: Todo) => editable(todo) && update.mutate({ input: shiftTodoToTomorrow(todo), todo }),
    toggle: (todo: Todo) => editable(todo) && toggle.mutate(todo),
    update: (todo: Todo, input: UpdateTodoInput) => editable(todo) && update.mutate({ input, todo })
  };
}
