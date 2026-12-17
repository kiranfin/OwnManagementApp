import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Alert } from "react-native";
import { serverApi } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { ConnectCommand } from "../types";
import { shouldPollConnect } from "../utils/server";
import { useFocusedPollInterval } from "./useScreenTimers";

/** The backend gets a report within seconds of the install script, so the waiting state asks often. */
const CONNECT_POLL_MS = 3000;

/**
 * Asks the backend for a command when the panel opens, and again on `refresh` ("Neuer Befehl", which stops the old one).
 * With `serverId` the command is bound to that server ("Neu verbinden"). Mount the panel anew for every opening.
 */
export function useConnectCommand(serverId: string | null) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const mutation = useMutation<ConnectCommand, Error, void>({
    mutationFn: () => serverApi.createConnect(token, serverId ?? undefined),
    onError: (error) => Alert.alert("Befehl konnte nicht erstellt werden", error.message)
  });
  const { mutate } = mutation;

  useEffect(() => {
    mutate();
  }, [mutate]);

  return { command: mutation.data ?? null, creating: mutation.isPending, failed: mutation.isError, refresh: () => mutate() };
}

/**
 * The servers that connected with a command, asked every 3 seconds until one did or the command expired. When one shows
 * up the overview is loaded again, so the page already has the new server.
 */
export function useConnectStatus(connectId: string | null) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const pollInterval = useFocusedPollInterval(CONNECT_POLL_MS);
  const query = useQuery({
    enabled: connectId !== null,
    queryFn: () => serverApi.connectStatus(token, connectId ?? ""),
    queryKey: ["server", "connect", connectId],
    refetchInterval: (current) => (shouldPollConnect(current.state.data) ? pollInterval : false)
  });
  const found = (query.data?.servers.length ?? 0) > 0;

  useEffect(() => {
    if (found) void queryClient.invalidateQueries({ queryKey: ["server", "overview"] });
  }, [found, queryClient]);

  return query;
}
