import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { birthdaysApi, CreateBirthdayInput, ImportBirthdayEntry, ImportBirthdaysResult, UpdateBirthdayInput } from "../api/birthdays.api";
import { useAuthStore } from "../store/auth.store";
import { Birthday } from "../types";
import { importChunks } from "../utils/contactImport";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

export function useBirthdays() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => birthdaysApi.list(token ?? ""),
    queryKey: ["birthdays", userId]
  });
}

/** Create, update and remove. Every mutation invalidates ["birthdays"] so the list, Heute and the reminders refresh. */
export function useBirthdayActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["birthdays"] });

  const create = useMutation<Birthday, Error, CreateBirthdayInput>({
    mutationFn: (input) => birthdaysApi.create(token, input),
    onError: (error) => Alert.alert("Geburtstag konnte nicht gespeichert werden", errorMessage(error)),
    onSettled: refresh
  });

  const update = useMutation<Birthday, Error, { id: string; input: UpdateBirthdayInput }>({
    mutationFn: ({ id, input }) => birthdaysApi.update(token, id, input),
    onError: (error) => Alert.alert("Geburtstag konnte nicht gespeichert werden", errorMessage(error)),
    onSettled: refresh
  });

  const remove = useMutation<{ success: true }, Error, Birthday>({
    mutationFn: (birthday) => birthdaysApi.remove(token, birthday.id),
    onError: (error) => Alert.alert("Geburtstag konnte nicht gelöscht werden", errorMessage(error)),
    onSettled: refresh
  });

  return {
    create: (input: CreateBirthdayInput, onSuccess?: () => void) => create.mutate(input, { onSuccess: () => onSuccess?.() }),
    remove: (birthday: Birthday, onSuccess?: () => void) => remove.mutate(birthday, { onSuccess: () => onSuccess?.() }),
    saving: create.isPending || update.isPending || remove.isPending,
    update: (id: string, input: UpdateBirthdayInput, onSuccess?: () => void) =>
      update.mutate({ id, input }, { onSuccess: () => onSuccess?.() })
  };
}

/** Adds the chosen contacts in chunks of the backend limit and sums up the counts. */
export function useBirthdayImport() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();

  return useMutation<ImportBirthdaysResult, Error, ImportBirthdayEntry[]>({
    mutationFn: async (entries) => {
      const total: ImportBirthdaysResult = { created: 0, invalid: 0, skipped: 0 };
      for (const chunk of importChunks(entries)) {
        const result = await birthdaysApi.importMany(token, chunk);
        total.created += result.created;
        total.invalid += result.invalid;
        total.skipped += result.skipped;
      }
      return total;
    },
    onError: (error) => Alert.alert("Import fehlgeschlagen", errorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["birthdays"] })
  });
}
