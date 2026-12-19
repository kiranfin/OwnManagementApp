import { Pressable, View } from "react-native";
import { formatTime } from "../../utils/transit";
import { Text } from "./Text";

type RefreshState = {
  /** When the data on screen was fetched (ms), 0 when never. */
  dataUpdatedAt: number;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
};

/**
 * Slim line under the header for a list whose refresh failed while its cached data is still on screen:
 * "Stand von 14:02, nicht aktualisiert" and a text action to try again. Renders nothing while the data is fine.
 * A screen shows the full error `StateView` only when there is no data at all (`isError && !data`).
 */
export function StaleNotice({ query }: { query: RefreshState }) {
  if (!query.isError || !query.dataUpdatedAt) return null;

  const since = formatTime(new Date(query.dataUpdatedAt).toISOString());

  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center justify-between gap-3">
      <Text className="flex-1" tone="muted" variant="bodyS">
        {`Stand von ${since}, nicht aktualisiert`}
      </Text>
      <Pressable
        accessibilityLabel="Erneut versuchen"
        accessibilityRole="button"
        className="min-h-11 justify-center"
        disabled={query.isFetching}
        onPress={() => void query.refetch()}
      >
        <Text className={query.isFetching ? "opacity-50" : ""} tone="accent" variant="labelS">
          Erneut versuchen
        </Text>
      </Pressable>
    </View>
  );
}
