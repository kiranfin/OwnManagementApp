import { View, ViewProps } from "react-native";
import { PAGE_MAX_WIDTH } from "../layout/pageColumn";

/**
 * Screens that build their page themselves use this as their outer view. In the Windows app there is nothing to keep
 * clear of, so it is the centered column of the other pages.
 */
export function SafeArea({ children, style, ...props }: ViewProps & { className?: string; edges?: string[] }) {
  return (
    <View {...props} style={[{ alignSelf: "center", maxWidth: PAGE_MAX_WIDTH, width: "100%" }, style]}>
      {children}
    </View>
  );
}
