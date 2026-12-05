import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  inset?: boolean;
};

/** Page on paper inside the safe area. Scrolls by default; side padding 16, gap 16. */
export function Screen({ children, inset = true, scroll = true }: ScreenProps) {
  if (!scroll) {
    return (
      <SafeAreaView className="flex-1 bg-paper">
        <View className={`flex-1 ${inset ? "p-4" : ""}`}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScrollView contentContainerClassName={inset ? "gap-4 p-4 pb-[108px]" : ""} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
