import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { useAuthStore } from "../store/auth.store";
import { useThemeStore } from "../store/theme.store";
import { useTokens } from "../theme/useTokens";
import { AuthNavigator } from "./AuthNavigator";
import { InviteLinkHandler } from "./InviteLinkHandler";
import { linking } from "./linking";
import { MainTabs } from "./MainTabs";

export function RootNavigator() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const mode = useThemeStore((state) => state.mode);
  const tokens = useTokens();
  const navigationTheme = {
    ...(mode === "dark" ? DarkTheme : DefaultTheme),
    colors: {
      ...(mode === "dark" ? DarkTheme.colors : DefaultTheme.colors),
      background: tokens.paper,
      border: tokens.line,
      card: tokens.surface,
      notification: tokens.danger,
      primary: tokens.accent,
      text: tokens.ink
    }
  };

  return (
    <NavigationContainer linking={linking} theme={navigationTheme}>
      {accessToken ? <MainTabs /> : <AuthNavigator />}
      <InviteLinkHandler />
    </NavigationContainer>
  );
}
