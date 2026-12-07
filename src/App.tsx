import "./global.css";

import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect, useState } from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { CalendarSync } from "./calendar/CalendarSync";
import { StateView } from "./components/ui/StateView";
import { NotificationScheduler } from "./notifications/NotificationScheduler";
import { RootNavigator } from "./navigation/RootNavigator";
import { useAuthStore } from "./store/auth.store";
import { hydrateBackendStore } from "./store/backend.store";
import { useThemeStore } from "./store/theme.store";
import { useTokens } from "./theme/useTokens";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000
    }
  }
});

export function App() {
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const mode = useThemeStore((state) => state.mode);
  const tokens = useTokens();
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateBackendStore()
      .then(bootstrap)
      .finally(() => setReady(true));
  }, [bootstrap]);

  // A font error must not block the app: text then falls back to the system font.
  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <>
        <StatusBar backgroundColor={tokens.paper} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
        <StateView type="loading" />
      </>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar backgroundColor={tokens.paper} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
          <NotificationScheduler />
          <CalendarSync />
          <RootNavigator />
        </QueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
