import { StyleSheet, Text, View } from "react-native";
import { CalendarDays } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { radius } from "../../theme/tokens";
import { TodoSource } from "../../types";
import { fonts } from "../../theme/fonts";

const SOURCE_LABELS: Record<TodoSource, string> = {
  samsung: "Samsung"
};

/** Small pill that shows where a read-only entry comes from. Normal todos have no badge. */
export function SourceBadge({ source }: { source: TodoSource }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.badge, { backgroundColor: colors.input }]}>
      <CalendarDays color={colors.textSoft} size={11} strokeWidth={2.4} />
      <Text numberOfLines={1} style={[styles.text, { color: colors.textSoft }]}>
        {SOURCE_LABELS[source]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  text: {
    fontSize: 11,
    fontFamily: fonts.semibold
  }
});
