import type { FlexWidgetStyle } from "react-native-android-widget";

/**
 * The style without the keys whose value is undefined. The widget library checks many style keys with `in`
 * (padding, margin, border, width, height), so an undefined `paddingHorizontal` still counts and resets the
 * padding to 0. Every block that passes optional values on runs its style through this first.
 */
export function cleanStyle(style: FlexWidgetStyle): FlexWidgetStyle {
  return Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined));
}
