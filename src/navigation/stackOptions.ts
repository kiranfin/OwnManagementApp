import { NativeStackNavigationOptions } from "@react-navigation/native-stack";

/**
 * Options shared by every stack of the main tabs. Screens change with the platform's own animation (a custom
 * slide felt worse on the device), screens add their own options only when they differ.
 */
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerShown: false
};
