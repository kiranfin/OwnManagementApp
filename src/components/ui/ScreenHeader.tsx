import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ChevronLeft } from "./icons";
import { IconButton } from "./IconButton";
import { useThemeColors } from "../../store/theme.store";
import { spacing, typography } from "../../theme/tokens";

type ScreenHeaderProps = {
  /** Buttons on the right, usually IconButtons or a segmented switch. */
  actions?: ReactNode;
  /** Shows a back button and switches to the compact sub screen layout. */
  onBack?: () => void;
  subtitle?: ReactNode;
  title: string;
};

/**
 * The one header every screen uses.
 * Without onBack (tab start screens): subtitle above a large title.
 * With onBack (sub screens): back button, title and a short summary below it.
 */
export function ScreenHeader({ actions, onBack, subtitle, title }: ScreenHeaderProps) {
  const colors = useThemeColors();

  if (!onBack) {
    return (
      <View style={styles.rootHeader}>
        <View style={styles.text}>
          {subtitle ? (
            <Text numberOfLines={1} style={[styles.rootSubtitle, { color: colors.muted }]}>
              {subtitle}
            </Text>
          ) : null}
          <Text numberOfLines={1} style={[styles.rootTitle, { color: colors.text }]}>
            {title}
          </Text>
        </View>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
    );
  }

  return (
    <View style={styles.stackHeader}>
      <IconButton accessibilityLabel="Zurück" icon={ChevronLeft} onPress={onBack} size={20} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={[styles.stackTitle, { color: colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[styles.stackSubtitle, { color: colors.muted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  rootHeader: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingTop: spacing.sm
  },
  rootSubtitle: {
    ...typography.meta,
    fontWeight: "600"
  },
  rootTitle: {
    ...typography.display
  },
  stackHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingTop: spacing.xs
  },
  stackSubtitle: {
    ...typography.meta
  },
  stackTitle: {
    ...typography.title
  },
  text: {
    flex: 1,
    gap: 1,
    minWidth: 0
  }
});
