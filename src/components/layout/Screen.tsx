import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeArea } from "../ui/SafeArea";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  inset?: boolean;
};

/** Page on paper inside the safe area. Scrolls by default; side padding 16, gap 16. */
export function Screen({ children, inset = true, scroll = true }: ScreenProps) {
  if (!scroll) {
    return (
      <SafeArea className="flex-1 bg-paper">
        <View className={`flex-1 ${inset ? "p-4" : ""}`}>{children}</View>
      </SafeArea>
    );
  }

  return (
    <SafeArea className="flex-1 bg-paper">
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerClassName={inset ? "gap-4 p-4 pb-[108px]" : ""} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeArea>
  );
}
