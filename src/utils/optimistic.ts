import { QueryClient, QueryFilters, QueryKey } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { userErrorMessage } from "./errors";
import { haptic } from "./haptics";

/** What the cache held before an optimistic change, to put back when the request fails. */
export type CacheSnapshot = [QueryKey, unknown][];

/**
 * Cancels the running loads of the queries matching `filters` (a reload must not overwrite the change), snapshots them
 * and runs every cached value through `change`. For mutations that keep TanStack's `onMutate` / `onError` shape.
 */
export async function applyOptimistic<TData>(queryClient: QueryClient, filters: QueryFilters, change: (data: TData) => TData): Promise<CacheSnapshot> {
  await queryClient.cancelQueries(filters);
  const snapshot = queryClient.getQueriesData<TData>(filters);
  queryClient.setQueriesData<TData>(filters, (current) => (current === undefined ? current : change(current)));
  return snapshot;
}

/** Puts a snapshot of `applyOptimistic` back. */
export function restoreSnapshot(queryClient: QueryClient, snapshot: CacheSnapshot | undefined) {
  for (const [key, data] of snapshot ?? []) queryClient.setQueryData(key, data);
}

/**
 * Shows a change in the cache at once, sends the request and takes the change back when it fails.
 *
 * Queries matching `filters` are cancelled, snapshotted, and every cached list or object is run through `change`
 * (return the value as it is to leave a query alone). The answer of `request` is returned so the caller can write it
 * into the cache. A failure restores the snapshot, shows `errorTitle` with the reason in a German alert and resolves
 * to `null`.
 */
export async function optimisticChange<TData, TAnswer>(
  queryClient: QueryClient,
  filters: QueryFilters,
  change: (data: TData) => TData,
  request: () => Promise<TAnswer>,
  errorTitle: string
): Promise<TAnswer | null> {
  const snapshot = await applyOptimistic(queryClient, filters, change);

  try {
    return await request();
  } catch (error) {
    restoreSnapshot(queryClient, snapshot);
    haptic.error();
    showAlert(errorTitle, userErrorMessage(error));
    return null;
  }
}
