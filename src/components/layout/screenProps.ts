import type { ReactNode } from "react";

/** Props of `Screen`, the same on the phone and in the Windows app. */
export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  inset?: boolean;
  /** Windows only: the widest the page column gets, for pages laid out for a wide window. */
  columnWidth?: number | "100%";
  /** Leaves room under the content for the floating create button, so the last row is not covered. */
  fab?: boolean;
  /** Turns on reloading: pull to refresh on the phone. The spinner shows until the returned promise settles. */
  onRefresh?: () => Promise<unknown>;
};
