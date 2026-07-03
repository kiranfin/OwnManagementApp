import { Text, TextInput, TextInputProps, StyleSheet, View } from "react-native";
import { colors } from "../../theme/colors";

type FieldProps = TextInputProps & {
  label: string;
};

export function Field({ label, multiline, style, ...props }: FieldProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor="#98A2B3"
        style={[styles.input, multiline && styles.multiline, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700"
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: "top"
  },
  wrapper: {
    gap: 6
  }
});
