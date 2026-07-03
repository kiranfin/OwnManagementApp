import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type StateViewProps = {
  message?: string;
  title: string;
  type?: "empty" | "error" | "loading";
};

export function StateView({ message, title, type = "empty" }: StateViewProps) {
  return (
    <View style={styles.wrapper}>
      {type === "loading" ? <ActivityIndicator color={colors.primary} /> : null}
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    color: colors.muted,
    fontSize: 14,
    textAlign: "center"
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center"
  },
  wrapper: {
    alignItems: "center",
    gap: 8,
    padding: 24
  }
});
