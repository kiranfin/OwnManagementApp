import { persistQueryClientRestore, persistQueryClientSave } from "@tanstack/react-query-persist-client";
import type { QueryKey } from "@tanstack/react-query";
import { queryClient } from "../offline/queryClient";
import { persistOptions } from "../offline/queryPersister";
import { shouldPersistQuery } from "../offline/persistedQueries";

/** What a widget knows about one query: the data, when it was fetched and whether the last fetch failed. */
export type Cached<T> = { data: T | undefined; offline: boolean; updatedAt: number | null };

let restored: Promise<void> | null = null;

/** Saves that are asked for within this time become one. A widget with several sources finishes them close together. */
const SAVE_GATHER_MS = 300;

let gatheredSave: Promise<void> | null = null;

/**
 * Writes the cache to the device. Every write serializes the whole cache, so the calls of one burst (the sources of
 * one widget, several widgets of one update) share a single write. Each caller still waits until its data is saved.
 */
function saveCache() {
  gatheredSave ??= new Promise<void>((resolve) => setTimeout(resolve, SAVE_GATHER_MS)).then(() => {
    gatheredSave = null;
    return persistQueryClientSave({ ...persistOptions, queryClient });
  });
  return gatheredSave;
}

/**
 * Loads the cache from the device once, when the app is not running (the query client is empty then).
 * With a running app the in memory cache is already the freshest copy and is left alone.
 */
export function ensureCacheRestored() {
  restored ??= (async () => {
    if (queryClient.getQueryCache().getAll().length > 0) return;
    await persistQueryClientRestore({ ...persistOptions, queryClient });
  })().catch((error: unknown) => {
    // A failed read must not stick for the rest of the process, the next widget event tries again.
    restored = null;
    throw error;
  });
  return restored;
}

/** The cached data of a query without any request. */
export function readCached<T>(key: QueryKey): Cached<T> {
  const state = queryClient.getQueryState<T>(key);
  return { data: state?.data, offline: false, updatedAt: state?.dataUpdatedAt || null };
}

/**
 * The newest cached data among the queries whose key starts with `prefix` and passes `accept`, without a request.
 * Lets a widget show what any screen of the app loaded, even when the screen asked with other parameters.
 */
export function readNewest<T>(prefix: QueryKey, accept: (key: QueryKey) => boolean = () => true): Cached<T> {
  const newest = queryClient
    .getQueryCache()
    .findAll({ queryKey: prefix })
    .filter((query) => query.state.data !== undefined && accept(query.queryKey))
    .reduce<Cached<T> | null>((best, query) => {
      const updatedAt = query.state.dataUpdatedAt || null;
      return best && (best.updatedAt ?? 0) >= (updatedAt ?? 0) ? best : { data: query.state.data as T, offline: false, updatedAt };
    }, null);
  return newest ?? { data: undefined, offline: false, updatedAt: null };
}

/**
 * Longest a widget waits for the backend. The system stops the background task after 30 seconds, and a widget that
 * has not been drawn by then stays empty, so a slow backend must end in the cached data instead.
 */
const FETCH_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms / 1000}s`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

/**
 * Fetches a query through the shared client and keeps the result on the device for the next start. A failed fetch
 * keeps whatever was cached and marks the result as offline, so the widget can say "Stand 08:02".
 */
export async function loadFresh<T>(key: QueryKey, fetcher: () => Promise<T>): Promise<Cached<T>> {
  try {
    // `networkMode: "always"` and no retry: offline the query would otherwise wait for a connection that never comes.
    const data = await withTimeout(queryClient.fetchQuery({ networkMode: "always", queryFn: fetcher, queryKey: key, retry: false, staleTime: 0 }), FETCH_TIMEOUT_MS);
    if (shouldPersistQuery({ queryKey: key, state: { status: "success" } })) await saveCache();
    return { ...readCached<T>(key), data, offline: false };
  } catch (error) {
    console.warn("Widget: Daten konnten nicht geladen werden", key, error);
    return { ...readCached<T>(key), offline: true };
  }
}

/** Writes new data into the shared cache and onto the device, for the optimistic state after a tap in a widget. */
export async function writeCached<T>(key: QueryKey, update: (current: T | undefined) => T | undefined) {
  queryClient.setQueryData<T>(key, update);
  await saveCache();
}
