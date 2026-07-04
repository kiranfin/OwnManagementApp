import { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemeColors } from "../../store/theme.store";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  inset?: boolean;
};

export function Screen({ children, inset = true, scroll = true }: ScreenProps) {
  const colors = useThemeColors();

  if (!scroll) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={[styles.content, !inset && styles.noInset]}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.scrollContent, !inset && styles.noInset]} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16
  },
  noInset: {
    padding: 0
  },
  safeArea: {
    flex: 1
  },
  scrollContent: {
    gap: 16,
    padding: 16,
    paddingBottom: 108
  }
});
