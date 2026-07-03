import { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { colors } from "../../theme/colors";

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

const styles = StyleSheet.create({
  muted: {
    color: colors.muted,
    fontSize: 14
  },
  section: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900"
  }
});
