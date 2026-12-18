import { useState } from "react";
import { RefreshControl } from "react-native";
import { useTokens } from "../theme/useTokens";

/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

/**
 * The pull to refresh control of every scrolling screen. The spinner only shows for a pull (background refetches never set it)
 * and stays until `onRefresh` settles, but at least `MIN_REFRESH_MS`.
 */
export function usePullRefreshControl(onRefresh: () => Promise<unknown>) {
  const tokens = useTokens();
  const [refreshing, setRefreshing] = useState(false);

  const pull = async () => {
    setRefreshing(true);
    try {
      await Promise.all([onRefresh(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    } finally {
      setRefreshing(false);
    }
  };

  return <RefreshControl colors={[tokens.accent]} onRefresh={() => void pull()} refreshing={refreshing} tintColor={tokens.accentText} />;
}
