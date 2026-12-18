import { useQueries } from "@tanstack/react-query";
import { serverApi } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { DiscoveredService, ServerView } from "../types";

const FINDS_STALE_MS = 2 * 60 * 1000;

/**
 * The finds of every server whose agent is online, one query per server (the same cache key as `useDiscoveredServices`,
 * so the server page has them already). Fine for the two or three servers this app is made for.
 */
export function useAllFinds(servers: ServerView[]): { finds: { server: ServerView; items: DiscoveredService[] }[]; total: number } {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const online = servers.filter((server) => server.agent.state === "online");
  const results = useQueries({
    queries: online.map((server) => ({
      queryFn: () => serverApi.discovered(token, server.id),
      queryKey: ["server", "discovered", server.id],
      staleTime: FINDS_STALE_MS
    }))
  });

  const finds = online.flatMap((server, index) => {
    const items = results[index]?.data ?? [];
    return items.length ? [{ items, server }] : [];
  });

  return { finds, total: finds.reduce((sum, entry) => sum + entry.items.length, 0) };
}
