import { StyleProp, Text, TextInput, TextInputProps, StyleSheet, View, ViewStyle } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius } from "../../theme/tokens";

type FieldProps = TextInputProps & {
  containerStyle?: StyleProp<ViewStyle>;
  label: string;
};

export function Field({ containerStyle, label, multiline, style, ...props }: FieldProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Text style={[styles.label, { color: colors.textSoft }]}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.muted}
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
    borderRadius: radius.sm,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  label: {
    fontSize: 13,
    fontWeight: "600"
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: "top"
  },
  wrapper: {
    gap: 6
  }
});
