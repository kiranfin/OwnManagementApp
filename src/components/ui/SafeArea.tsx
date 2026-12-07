import { SafeAreaView } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

/** SafeAreaView with className support (the library component has none by itself). */
export const SafeArea = withUniwind(SafeAreaView);
