import { useMutation, useQueryClient } from "@tanstack/react-query";
import { financeApi } from "../api/finance.api";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Fehler");

/**
 * Changes of the Finanzen module that are not a bank dialog. Every one of them only touches what the app shows or the
 * connections themselves, never money. After a change the Finanzen queries reload, because totals and shares move together.
 */
export function useFinanceActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  // Not returned from `onSuccess`: the mutation must not stay pending until the reload ends.
  const reload = () => void queryClient.invalidateQueries({ queryKey: ["finance"] });

  const remove = useMutation({
    mutationFn: (connectionId: string) => financeApi.removeConnection(token, connectionId),
    onError: (error) => showAlert("Verbindung konnte nicht getrennt werden", errorMessage(error)),
    onSuccess: reload
  });

  const setVisible = useMutation({
    mutationFn: ({ connectionId, visibleIds }: { connectionId: string; visibleIds: string[] }) => financeApi.setVisibleAccounts(token, connectionId, visibleIds),
    onError: (error) => showAlert("Konten konnten nicht gespeichert werden", errorMessage(error)),
    onSuccess: reload
  });

  const chooseDepot = useMutation({
    mutationFn: ({ connectionId, portfolioId }: { connectionId: string; portfolioId: string }) => financeApi.chooseDepot(token, connectionId, portfolioId),
    onError: (error) => showAlert("Depot konnte nicht gewählt werden", errorMessage(error)),
    onSuccess: reload
  });

  return { chooseDepot, reload, remove, setVisible };
}
