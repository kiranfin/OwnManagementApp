import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { CreateNoteInput, NoteFilters, UpdateNoteInput, notesApi } from "../api/notes.api";
import { useAuthStore } from "../store/auth.store";
import { useUndoableDeletionStore } from "../store/undoableDeletion.store";
import { Note } from "../types";
import { sortNotes } from "../utils/notes";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

const noteKey = (userId: string | undefined, id: string) => ["note", userId, id];
const listsKey = (userId: string | undefined) => ["notes", userId];

type ListSnapshot = [readonly unknown[], Note[] | undefined][];

/** The widget on Heute shows the pinned notes, so every change refreshes it as well. */
function invalidateAll(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["notes"] });
  queryClient.invalidateQueries({ queryKey: ["note"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
}

/** Writes a change into the detail cache and into every cached list (all search and tag variants). */
function applyPatch(queryClient: QueryClient, userId: string | undefined, id: string, patch: UpdateNoteInput) {
  const changes = { ...patch, updatedAt: new Date().toISOString() };
  queryClient.setQueryData<Note>(noteKey(userId, id), (note) => (note ? { ...note, ...changes } : note));
  queryClient.setQueriesData<Note[]>({ queryKey: listsKey(userId) }, (notes) =>
    notes ? sortNotes(notes.map((note) => (note.id === id ? { ...note, ...changes } : note))) : notes
  );
}

/** Note list, optionally filtered. Filters are sent to the backend, so search also covers the content. */
export function useNotes(filters: NoteFilters = {}, enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: enabled && Boolean(token && userId),
    queryFn: () => notesApi.list(token ?? "", filters),
    queryKey: [...listsKey(userId), filters]
  });
}

/** One note. Starts with the list entry, so the detail screen opens without waiting. */
export function useNote(id: string | undefined) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useQuery({
    enabled: Boolean(token && userId && id),
    initialData: () =>
      queryClient
        .getQueriesData<Note[]>({ queryKey: listsKey(userId) })
        .flatMap(([, notes]) => notes ?? [])
        .find((note) => note.id === id),
    queryFn: () => notesApi.get(token ?? "", id ?? ""),
    queryKey: noteKey(userId, id ?? "")
  });
}

export function useCreateNote() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateNoteInput) => notesApi.create(token, input),
    onError: (error) => showAlert("Notiz konnte nicht gespeichert werden", errorMessage(error)),
    onSuccess: (note) => {
      queryClient.setQueryData(noteKey(userId, note.id), note);
      invalidateAll(queryClient);
    }
  });
}

type UpdateVariables = { id: string; patch: UpdateNoteInput };

/** Changes show up at once and roll back when the request fails (ticking a checklist item must feel instant). */
export function useUpdateNote() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const mutationKey = ["notes", "update"];

  return useMutation({
    mutationFn: ({ id, patch }: UpdateVariables) => notesApi.update(token, id, patch),
    mutationKey,
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: noteKey(userId, id) });
      await queryClient.cancelQueries({ queryKey: listsKey(userId) });
      const snapshot = snapshotOf(queryClient, userId, id);
      applyPatch(queryClient, userId, id, patch);
      return snapshot;
    },
    onError: (error, _variables, context) => {
      if (context) restore(queryClient, userId, context);
      showAlert("Notiz konnte nicht gespeichert werden", errorMessage(error));
    },
    // A refetch between two quick changes would bring back the older state, so wait for the last one.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) <= 1) invalidateAll(queryClient);
    }
  });
}

/** Pin and unpin per note. The order of the lists changes right away. */
export function useTogglePin() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (note: Pick<Note, "id" | "pinned">) => (note.pinned ? notesApi.unpin(token, note.id) : notesApi.pin(token, note.id)),
    onMutate: async (note) => {
      await queryClient.cancelQueries({ queryKey: noteKey(userId, note.id) });
      await queryClient.cancelQueries({ queryKey: listsKey(userId) });
      const snapshot = snapshotOf(queryClient, userId, note.id);
      applyPatch(queryClient, userId, note.id, { pinned: !note.pinned });
      return snapshot;
    },
    onError: (error, _note, context) => {
      if (context) restore(queryClient, userId, context);
      showAlert("Notiz konnte nicht geändert werden", errorMessage(error));
    },
    onSettled: () => invalidateAll(queryClient)
  });
}

type Snapshot = { detail: Note | undefined; lists: ListSnapshot };

function snapshotOf(queryClient: QueryClient, userId: string | undefined, id: string): Snapshot {
  return {
    detail: queryClient.getQueryData<Note>(noteKey(userId, id)),
    lists: queryClient.getQueriesData<Note[]>({ queryKey: listsKey(userId) })
  };
}

function restore(queryClient: QueryClient, userId: string | undefined, snapshot: Snapshot) {
  for (const [key, notes] of snapshot.lists) queryClient.setQueryData(key, notes);
  const id = snapshot.detail?.id;
  if (id) queryClient.setQueryData(noteKey(userId, id), snapshot.detail);
}

/**
 * Deleting hides the note at once and offers "Rückgängig" for a few seconds. The backend can not
 * restore a note, so the delete request is only sent when that time is over (see `undoableDeletion.store`).
 */
export function useDeleteNote() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const start = useUndoableDeletionStore((state) => state.start);

  return async (note: Note) => {
    await queryClient.cancelQueries({ queryKey: listsKey(userId) });
    const snapshot = snapshotOf(queryClient, userId, note.id);
    queryClient.setQueriesData<Note[]>({ queryKey: listsKey(userId) }, (notes) => notes?.filter((entry) => entry.id !== note.id));

    start({
      commit: () => {
        notesApi
          .remove(token, note.id)
          .catch((error: unknown) => showAlert("Notiz konnte nicht gelöscht werden", errorMessage(error)))
          .finally(() => invalidateAll(queryClient));
      },
      restore: () => {
        restore(queryClient, userId, snapshot);
        invalidateAll(queryClient);
      },
      text: "Notiz gelöscht"
    });
  };
}
