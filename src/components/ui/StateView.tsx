import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { AlertCircle } from "./icons";

type StateViewProps = {
  message?: string;
  /** Without a title only the spinner is shown (app start). */
  title?: string;
  type?: "empty" | "error" | "loading";
};

/**
 * Loading, error and empty state in one look.
 * Loading and error replace the whole screen, so they sit inside the safe area (camera cutout, status bar)
 * and are centered. Empty is shown inline inside a Screen.
 */
export function StateView({ message, title, type = "empty" }: StateViewProps) {
  const colors = useThemeColors();

  const content = (
    <View style={styles.content}>
      {type === "loading" ? (
        <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
          <ActivityIndicator color={colors.accentText} size="large" />
        </View>
      ) : null}
      {type === "error" ? (
        <View style={[styles.badge, { backgroundColor: colors.dangerSoft }]}>
          <AlertCircle color={colors.dangerText} size={28} />
        </View>
      ) : null}
      {title ? <Text style={[styles.title, { color: colors.text }]}>{title}</Text> : null}
      {message ? <Text style={[styles.message, { color: colors.muted }]}>{message}</Text> : null}
    </View>
  );

  if (type === "empty") {
    return <View style={styles.inline}>{content}</View>;
  }

  return (
    <SafeAreaView accessibilityLiveRegion="polite" style={[styles.fullScreen, { backgroundColor: colors.background }]}>
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 64,
    justifyContent: "center",
    marginBottom: spacing.xs,
    width: 64
  },
  content: {
    alignItems: "center",
    gap: spacing.sm,
    maxWidth: 320,
    paddingHorizontal: spacing.xxl
  },
  fullScreen: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  inline: {
    alignItems: "center",
    padding: spacing.xxl
  },
  message: {
    ...typography.meta,
    textAlign: "center"
  },
  title: {
    ...typography.section,
    textAlign: "center"
  }
});
