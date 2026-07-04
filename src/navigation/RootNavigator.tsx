import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { useAuthStore } from "../store/auth.store";
import { useThemeColors, useThemeStore } from "../store/theme.store";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabs } from "./MainTabs";

export function RootNavigator() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const mode = useThemeStore((state) => state.mode);
  const colors = useThemeColors();
  const navigationTheme = {
    ...(mode === "dark" ? DarkTheme : DefaultTheme),
    colors: {
      ...(mode === "dark" ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      border: colors.border,
      card: colors.card,
      notification: colors.danger,
      primary: colors.primary,
      text: colors.text
    }
  };

  return <NavigationContainer theme={navigationTheme}>{accessToken ? <MainTabs /> : <AuthNavigator />}</NavigationContainer>;
}
