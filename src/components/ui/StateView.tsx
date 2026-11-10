import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";

type StateViewProps = {
  message?: string;
  title: string;
  type?: "empty" | "error" | "loading";
};

export function StateView({ message, title, type = "empty" }: StateViewProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.wrapper}>
      {type === "loading" ? <ActivityIndicator color={colors.primary} /> : null}
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {message ? <Text style={[styles.message, { color: colors.muted }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    textAlign: "center"
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center"
  },
  wrapper: {
    alignItems: "center",
    gap: 8,
    padding: 24
  }
});
