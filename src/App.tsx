import "./global.css";

import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect, useState } from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { CalendarSync } from "./calendar/CalendarSync";
import { AlertHost } from "./components/ui/AlertHost";
import { DesktopBridge } from "./desktop/DesktopBridge";
import { DesktopFrame } from "./desktop/DesktopFrame";
import { StateView } from "./components/ui/StateView";
import { SheetHost } from "./components/ui/SheetHost";
import { ToastHost } from "./components/ui/ToastHost";
import { setupFocusManager, setupOnlineManager } from "./offline/network";
import { queryClient } from "./offline/queryClient";
import { persistOptions } from "./offline/queryPersister";
import { NutritionOutboxSync } from "./offline/NutritionOutboxSync";
import { SessionKeeper } from "./offline/SessionKeeper";
import { ShoppingOutboxSync } from "./offline/ShoppingOutboxSync";
import { HealthConnectSync } from "./health/HealthConnectSync";
import { BrushSync } from "./health/BrushSync";
import { SleepNightSync } from "./health/SleepNightSync";
import { NotificationActions } from "./notifications/NotificationActions";
import { NotificationScheduler } from "./notifications/NotificationScheduler";
import { PushSync } from "./notifications/PushSync";
import { notificationsSupported } from "./notifications/support";
import { RootNavigator } from "./navigation/RootNavigator";
import { useAuthStore } from "./store/auth.store";
import { hydrateBackendStore, selectNeedsServer, useBackendStore } from "./store/backend.store";
import { useThemeStore } from "./store/theme.store";
import { useTokens } from "./theme/useTokens";
import { WidgetSync } from "./widgets/WidgetSync";

setupOnlineManager();
setupFocusManager();

export function App() {
  return (
    <DesktopFrame>
      <AppContent />
    </DesktopFrame>
  );
}

function AppContent() {
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const mode = useThemeStore((state) => state.mode);
  const tokens = useTokens();
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateBackendStore()
      // Without a server there is nothing to restore against, the server screen calls bootstrap once it has one.
      .then(() => (selectNeedsServer(useBackendStore.getState()) ? undefined : bootstrap()))
      .finally(() => setReady(true));
  }, [bootstrap]);

  // A font error must not block the app: text then falls back to the system font.
  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      // The web version of the safe area needs the provider here too. The initial metrics draw it without waiting for a measurement.
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar backgroundColor={tokens.paper} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
        <StateView type="loading" />
      </SafeAreaProvider>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <HeroUINativeProvider>
            <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
              <StatusBar backgroundColor={tokens.paper} barStyle={mode === "dark" ? "light-content" : "dark-content"} translucent={false} />
              {notificationsSupported ? <NotificationScheduler /> : null}
              {notificationsSupported ? <NotificationActions /> : null}
              <HealthConnectSync />
              <SleepNightSync />
              <BrushSync />
              <CalendarSync />
              <ShoppingOutboxSync />
              <NutritionOutboxSync />
              <SessionKeeper />
              <DesktopBridge />
              <WidgetSync />
              <RootNavigator />
              <SheetHost />
              <ToastHost />
              <AlertHost />
              {notificationsSupported ? <PushSync /> : null}
            </PersistQueryClientProvider>
          </HeroUINativeProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
