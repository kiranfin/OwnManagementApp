import { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { duration } from "../theme/motion";

/**
 * Options shared by every stack of the main tabs: the new page slides in from the right while the old one shifts left
 * and dims (the native `slide_from_right` feel), with one app wide duration. Screens add their own options only when they differ.
 */
export const stackScreenOptions: NativeStackNavigationOptions = {
  animation: "slide_from_right",
  animationDuration: duration.page,
  headerShown: false
};
