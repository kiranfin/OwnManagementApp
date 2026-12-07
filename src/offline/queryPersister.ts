import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { PersistQueryClientOptions } from "@tanstack/react-query-persist-client";
import { version } from "../../package.json";
import { shouldPersistQuery } from "./persistedQueries";

/** How long a saved copy stays usable. The query client keeps unused data in memory for the same time. */
export const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Writes to disk at most this often, so a burst of updates is one write. */
const WRITE_THROTTLE_MS = 1000;

export const queryPersister = createAsyncStoragePersister({
  key: "own-management-query-cache",
  storage: AsyncStorage,
  throttleTime: WRITE_THROTTLE_MS
});

export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  // A new app version may change the shape of cached data, so its cache starts empty.
  buster: version,
  dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  maxAge: CACHE_MAX_AGE_MS,
  persister: queryPersister
};
