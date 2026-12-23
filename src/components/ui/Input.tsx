import { forwardRef, useState } from "react";
import { TextInput, TextInputProps } from "react-native";

/** Ref type of `Input`, for `focus()` and friends. */
export type InputRef = TextInput;

export type InputProps = TextInputProps & {
  /**
   * Reshapes typed text (digits only, upper case) before it is shown and reported. Do this here and not in `onChangeText`:
   * when the parent's value stays the same because a character was rejected, the input would keep showing it.
   */
  format?: (text: string) => string;
};

export const digitsOnly = (text: string) => text.replace(/\D/g, "");

/**
 * The only text input of the app (a lint rule forbids the one of React Native). It holds the typed text itself and follows
 * `value` when the parent changes it. A plain controlled input needs the new value in the same render as the keystroke, which
 * a `BottomSheet` cannot do (its content reaches `SheetHost` one render later): the old text was written back and the cursor
 * jumped, so words came out backwards.
 */
export const Input = forwardRef<TextInput, InputProps>(function Input({ format, onChangeText, value, ...props }, ref) {
  const [text, setText] = useState(value);
  const [received, setReceived] = useState(value);

  if (value !== received) {
    setReceived(value);
    setText(value);
  }

  const change = (typed: string) => {
    const next = format ? format(typed) : typed;
    setText(next);
    onChangeText?.(next);
  };

  return <TextInput {...props} onChangeText={change} ref={ref} value={value === undefined ? undefined : text} />;
});
