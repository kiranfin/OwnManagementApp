import { ReactNode, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { SafeArea } from "../ui/SafeArea";

/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  inset?: boolean;
  /** Leaves room under the content for the floating create button, so the last row is not covered. */
  fab?: boolean;
  /** Turns on pull to refresh. The spinner shows until the returned promise settles. */
  onRefresh?: () => Promise<unknown>;
};

/** Page on paper inside the safe area. Scrolls by default; side padding 16, gap 16. */
export function Screen({ children, fab = false, inset = true, onRefresh, scroll = true }: ScreenProps) {
  const tokens = useTokens();
  // Only a pull sets this, so background refetches never show the spinner.
  const [pullRefreshing, setPullRefreshing] = useState(false);

  const pullToRefresh = async () => {
    if (!onRefresh) return;
    setPullRefreshing(true);
    try {
      await Promise.all([onRefresh(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    } finally {
      setPullRefreshing(false);
    }
  };

  if (!scroll) {
    return (
      <SafeArea className="flex-1 bg-paper">
        <View className={`flex-1 ${inset ? "p-4" : ""}`}>{children}</View>
      </SafeArea>
    );
  }

  return (
    <SafeArea className="flex-1 bg-paper">
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerClassName={inset ? `gap-4 p-4 ${fab ? "pb-20" : ""}` : ""}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl colors={[tokens.accent]} onRefresh={() => void pullToRefresh()} refreshing={pullRefreshing} tintColor={tokens.accentText} /> : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeArea>
  );
}
