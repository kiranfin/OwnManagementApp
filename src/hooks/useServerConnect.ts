import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { showAlert } from "../store/alert.store";
import { ConnectTarget, serverApi } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { AddressCheck, ConnectCommand, ConnectProgress, ConnectStatus } from "../types";
import { shouldPollConnect } from "../utils/server";
import { useLiveEvent, useLiveStatus } from "./useLive";
import { useFocusedPollInterval } from "./useScreenTimers";

/** Without the live socket the stage is asked for this often. With it, nothing is polled. */
const CONNECT_POLL_MS = 3000;

export type ConnectProgressEvent = ConnectProgress & { type: "connect.progress" };

/**
 * Checks what the user typed in the address field. `result` belongs to `checkedAddress`, so the caller compares it with
 * the field and ignores an answer for an older text. `onResult` gets null when the check itself could not run.
 */
export function useAddressCheck() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const mutation = useMutation<AddressCheck, Error, string>({ mutationFn: (address) => serverApi.checkAddress(token, address) });

  return {
    check: (address: string, onResult?: (result: AddressCheck | null) => void) =>
      mutation.mutate(address, { onError: () => onResult?.(null), onSuccess: (result) => onResult?.(result) }),
    checkedAddress: mutation.variables ?? null,
    checking: mutation.isPending,
    result: mutation.data ?? null
  };
}

/**
 * Asks the backend for a command when step 2 opens, and again on `refresh` ("Neuer Befehl", which stops the old one).
 * The target is a new server (name and address) or, for "Agent neu installieren", an existing one. Mount step 2 anew for every opening.
 */
export function useConnectCommand(target: ConnectTarget) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const mutation = useMutation<ConnectCommand, Error, void>({
    mutationFn: () => serverApi.createConnect(token, target),
    onError: (error) => showAlert("Befehl konnte nicht erstellt werden", error.message)
  });
  const { mutate } = mutation;

  useEffect(() => {
    mutate();
    // Only when step 2 opens: `mutate` is stable, so a changed target never replaces the command.
  }, [mutate]);

  return { command: mutation.data ?? null, creating: mutation.isPending, failed: mutation.isError, refresh: () => mutate() };
}

/**
 * Where a command stands. The live socket moves it at once (`connect.progress`), without a socket it is asked every
 * 3 seconds until the first report. When the server shows up the overview is loaded again, so the page has it.
 */
export function useConnectStatus(connectId: string | null) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const live = useLiveStatus();
  const pollInterval = useFocusedPollInterval(CONNECT_POLL_MS);
  const key = ["server", "connect", connectId];
  const query = useQuery({
    enabled: connectId !== null,
    queryFn: () => serverApi.connectStatus(token, connectId ?? ""),
    queryKey: key,
    refetchInterval: (current) => (!live && shouldPollConnect(current.state.data) ? pollInterval : false)
  });

  useLiveEvent<ConnectProgressEvent>("connect.progress", (event) => {
    if (event.connectId !== connectId) return;

    const known = queryClient.getQueryData<ConnectStatus>(key);
    // Before the first answer there is no expiry to merge into, so the answer is fetched instead.
    if (!known) {
      void queryClient.invalidateQueries({ queryKey: key });
      return;
    }
    queryClient.setQueryData<ConnectStatus>(key, {
      ...known,
      addressMatch: event.addressMatch ?? known.addressMatch,
      failReason: event.failReason,
      servers: event.server ? [event.server] : known.servers,
      stage: event.stage
    });
  });

  const found = (query.data?.servers.length ?? 0) > 0;

  useEffect(() => {
    if (found) void queryClient.invalidateQueries({ queryKey: ["server", "overview"] });
  }, [found, queryClient]);

  return query;
}
