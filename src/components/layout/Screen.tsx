import { ScrollView, View } from "react-native";
import { usePullRefreshControl } from "../../hooks/usePullRefreshControl";
import { SafeArea } from "../ui/SafeArea";
import type { ScreenProps } from "./screenProps";

const noRefresh = () => Promise.resolve();

/** Page on paper inside the safe area. Scrolls by default; side padding 16, gap 16. */
export function Screen({ children, fab = false, inset = true, onRefresh, scroll = true }: ScreenProps) {
  const refreshControl = usePullRefreshControl(onRefresh ?? noRefresh);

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
        refreshControl={onRefresh ? refreshControl : undefined}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeArea>
  );
}
