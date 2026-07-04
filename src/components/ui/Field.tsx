import { Text, TextInput, TextInputProps, StyleSheet, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";

type FieldProps = TextInputProps & {
  label: string;
};

export function Field({ label, multiline, style, ...props }: FieldProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.textSoft }]}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor="#98A2B3"
        style={[
          styles.input,
          { backgroundColor: colors.input, color: colors.text },
          multiline && styles.multiline,
          style
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderColor: "transparent",
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  label: {
    fontSize: 13,
    fontWeight: "800"
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: "top"
  },
  wrapper: {
    gap: 6
  }
});
