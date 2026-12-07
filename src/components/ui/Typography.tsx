import { ReactNode } from "react";
import { Text } from "./Text";

/** Large screen title. Prefer `Text variant="h1"` in new code. */
export function Title({ children }: { children: ReactNode }) {
  return <Text variant="h1">{children}</Text>;
}

/** Small uppercase label above a group of rows or cards. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text className="mx-1 mt-1 uppercase tracking-[0.7px]" tone="muted" variant="caption">
      {children}
    </Text>
  );
}

/** Secondary meta text. */
export function Muted({ children }: { children: ReactNode }) {
  return (
    <Text tone="muted" variant="bodyS">
      {children}
    </Text>
  );
}
