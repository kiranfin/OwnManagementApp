import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { financeApi } from "../api/finance.api";
import { useAuthStore } from "../store/auth.store";
import { FinanceRange, FinanceTransactionPage } from "../types";
import { useFocusedPollInterval } from "./useScreenTimers";

/** The backend reads the bank every 6 hours and Scalable every 45 minutes, asking more often only shows the same numbers. */
const OVERVIEW_POLL_MS = 2 * 60 * 1000;
const OVERVIEW_STALE_MS = 60 * 1000;

function useFinanceAuth() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return { enabled: Boolean(token && userId), token: token ?? "", userId };
}

/** Total, chart ranges, accounts and the last bookings in one answer. Also feeds the Heute tile. */
export function useFinanceOverview() {
  const { enabled, token, userId } = useFinanceAuth();
  const pollInterval = useFocusedPollInterval(OVERVIEW_POLL_MS);

  return useQuery({
    enabled,
    queryFn: () => financeApi.overview(token),
    queryKey: ["finance", "overview", userId],
    refetchInterval: pollInterval,
    staleTime: OVERVIEW_STALE_MS
  });
}

export function useFinanceAccount(accountId: string) {
  const { enabled, token, userId } = useFinanceAuth();

  return useQuery({ enabled, queryFn: () => financeApi.account(token, accountId), queryKey: ["finance", "account", userId, accountId], staleTime: OVERVIEW_STALE_MS });
}

/** Bookings of an account newest first, page by page. `search` is sent to the backend, which searches name, purpose and amount. */
export function useFinanceTransactions(accountId: string, search: string) {
  const { enabled, token, userId } = useFinanceAuth();
  const q = search.trim();

  return useInfiniteQuery({
    enabled,
    getNextPageParam: (page: FinanceTransactionPage) => page.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => financeApi.transactions(token, accountId, { cursor: pageParam, direction: "older", q: q || undefined }),
    queryKey: ["finance", "transactions", userId, accountId, q],
    staleTime: OVERVIEW_STALE_MS
  });
}

export function useFinanceDepot(range: FinanceRange) {
  const { enabled, token, userId } = useFinanceAuth();

  return useQuery({
    enabled,
    // A new range keeps the old chart on screen until its own points are there.
    placeholderData: keepPreviousData,
    queryFn: () => financeApi.depot(token, range),
    queryKey: ["finance", "depot", userId, range],
    staleTime: OVERVIEW_STALE_MS
  });
}

export function useFinanceConnections() {
  const { enabled, token, userId } = useFinanceAuth();

  return useQuery({ enabled, queryFn: () => financeApi.connections(token), queryKey: ["finance", "connections", userId], staleTime: OVERVIEW_STALE_MS });
}
