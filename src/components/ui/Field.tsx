import { forwardRef, useState } from "react";
import { View } from "react-native";
import { twMerge } from "tailwind-merge";
import { useTokens } from "../../theme/useTokens";
import { AlertCircle } from "./icons";
import { Input, InputRef, InputProps } from "./Input";
import { Text } from "./Text";

type FieldProps = InputProps & {
  /** Error text under the field. The field gets a danger outline. */
  error?: string;
  /** Helper text under the field, hidden while there is an error. */
  helper?: string;
  /** Classes merged into the input, e.g. a taller `min-h` for a text editor. */
  inputClassName?: string;
  /** Keeps the label for screen readers only, when the screen shows its own heading. */
  hideLabel?: boolean;
  label: string;
};

/**
 * Labeled text input: sunken, 48px (multiline grows), 2px focus outline, error row below.
 * Replaces both TextField and TextArea of the design system (`multiline` switches).
 */
export const Field = forwardRef<InputRef, FieldProps>(function Field({ error, helper, hideLabel, inputClassName, label, multiline, onBlur, onFocus, ...props }, ref) {
  const tokens = useTokens();
  const [focused, setFocused] = useState(false);
  const outline = error ? "border-danger-text bg-surface" : focused ? "border-focus bg-surface" : "border-transparent bg-surface-sunken";

  return (
    <View className="gap-1.5">
      {hideLabel ? null : (
        <Text tone="soft" variant="labelS">
          {label}
        </Text>
      )}
      <Input
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        className={twMerge(`rounded-sm border-2 px-4 text-base text-ink ${multiline ? "min-h-[120px] py-3" : "h-12"} ${outline}`, inputClassName)}
        multiline={multiline}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        placeholderTextColor={tokens.inkMuted}
        ref={ref}
        textAlignVertical={multiline ? "top" : "center"}
      />
      {error ? (
        <View className="flex-row items-center gap-1.5">
          <AlertCircle color={tokens.dangerText} size={14} />
          <Text tone="danger" variant="bodyS">
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text tone="muted" variant="bodyS">
          {helper}
        </Text>
      ) : null}
    </View>
  );
});
