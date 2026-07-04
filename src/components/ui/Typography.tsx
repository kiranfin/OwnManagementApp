import { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { useThemeColors } from "../../store/theme.store";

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
    fontSize: 14,
    lineHeight: 20
  },
  section: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 4,
    textTransform: "uppercase"
  },
  title: {
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: 0
  }
});
