import { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { typography } from "../../theme/tokens";

export function Title({ children }: { children: ReactNode }) {
  const colors = useThemeColors();

  return <Text style={[styles.title, { color: colors.text }]}>{children}</Text>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const colors = useThemeColors();

  return <Text style={[styles.section, { color: colors.muted }]}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  const colors = useThemeColors();

  return <Text style={[styles.muted, { color: colors.muted }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  muted: {
    ...typography.meta,
    fontSize: 14,
    lineHeight: 20
  },
  section: {
    ...typography.overline,
    marginHorizontal: 4,
    marginTop: 4
  },
  title: {
    ...typography.display
  }
});
