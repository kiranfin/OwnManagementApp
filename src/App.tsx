import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, StatusBar, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { CalendarSync } from "./calendar/CalendarSync";
import { NotificationScheduler } from "./notifications/NotificationScheduler";
import { RootNavigator } from "./navigation/RootNavigator";
import { useAuthStore } from "./store/auth.store";
import { hydrateBackendStore } from "./store/backend.store";
import { useThemeColors, useThemeStore } from "./store/theme.store";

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
  const colors = useThemeColors();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateBackendStore()
      .then(bootstrap)
      .finally(() => setReady(true));
  }, [bootstrap]);

  if (!ready) {
    return (
      <>
        <StatusBar backgroundColor={colors.background} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
        <View style={{ alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar backgroundColor={colors.background} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
        <NotificationScheduler />
        <CalendarSync />
        <RootNavigator />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
