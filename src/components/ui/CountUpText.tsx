import { ComponentProps } from "react";
import { useCountUp } from "../../hooks/useCountUp";
import { Text } from "./Text";

type CountUpTextProps = Omit<ComponentProps<typeof Text>, "children"> & {
  /** Turns the running number into the text, e.g. `(n) => \`${formatKcal(n)} kcal\``. Round inside, it gets fractions. */
  format: (value: number) => string;
  value: number;
};

/**
 * Text with a number that counts to its new value when it changes (another day, a glass of water), instead of the text
 * just being swapped. Tabular figures, so the width does not jitter while it counts.
 */
export function CountUpText({ format, value, ...props }: CountUpTextProps) {
  const shown = useCountUp(value);
  return (
    <Text tabular {...props}>
      {format(shown)}
    </Text>
  );
}
