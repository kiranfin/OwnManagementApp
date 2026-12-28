import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

/** Props of `BottomSheet`, the same on the phone and in the Windows app. */
export type BottomSheetProps = {
  /** Windows only, for a panel: the page beside it stays usable, so a click on it swaps the content instead of closing. */
  beside?: boolean;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  /** Windows only: a centered `dialog` over the window, or a `panel` on the right beside the page, for details. */
  desktop?: "dialog" | "panel";
  maxHeight?: ViewStyle["maxHeight"];
  /** Called after the exit animation, when the user closed the sheet (button, scrim, drag down, back). The parent then sets `visible` to false. */
  onClose: () => void;
  /** Fires once the sheet is completely gone. Use it to do something that must not happen while the sheet still slides out. */
  onClosed?: () => void;
  /** Windows only: the content has its own close button, so the sheet adds none. A sheet with a `title` has one anyway. */
  ownClose?: boolean;
  showHandle?: boolean;
  title?: string;
  visible?: boolean;
};
