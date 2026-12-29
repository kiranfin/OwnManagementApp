import { NavigationHelpers, ParamListBase } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";
import { useModuleLayoutStore } from "../store/moduleLayout.store";
import { useToastStore } from "../store/toast.store";
import { SETTINGS_ROUTE, sidebarRoutes } from "./routes";
import { NARROW_WIDTH, useShellStore } from "./shell.store";
import { Command } from "./shortcuts";

/**
 * Closes the side panel before something else opens (it saves on close). False while a dialog is open: it has to be
 * answered first.
 */
function leaveOverlays() {
  const { overlays } = useShellStore.getState();
  if (useToastStore.getState().dialogs.length > 0 || overlays.some((overlay) => overlay.kind === "modal")) return false;
  overlays.forEach((overlay) => overlay.close());
  return true;
}

/**
 * Everything the shell can be asked to do, by the title bar, the sidebar, the search and the keyboard: open a page, go back,
 * reload, show the search and fold the sidebar. Narrow windows start with a folded sidebar.
 */
export function useShellNavigation(navigation: NavigationHelpers<ParamListBase>, canGoBack: boolean) {
  const { width } = useWindowDimensions();
  const narrow = width < NARROW_WIDTH;
  const [sidebarChoice, setSidebarChoice] = useState<boolean | null>(null);
  const [searching, setSearching] = useState(false);

  const open = (route: string, params?: object) => {
    if (!leaveOverlays()) return;
    setSearching(false);
    navigation.navigate(route, params);
  };

  const goBack = () => {
    if (leaveOverlays() && navigation.canGoBack()) navigation.goBack();
  };

  const toggleSearch = () => {
    if (leaveOverlays()) setSearching((current) => !current);
  };

  const toggleSidebar = () => setSidebarChoice((choice) => !(choice ?? narrow));

  const run = (command: Command) => {
    if (command.type === "go") {
      const route = sidebarRoutes(useModuleLayoutStore.getState().hidden)[command.index];
      if (route) open(route);
    } else if (command.type === "back") goBack();
    else if (command.type === "newNote") open("NoteEditor");
    else if (command.type === "newTodo") open("TodosList", { create: true });
    else if (command.type === "refresh") void useShellStore.getState().refresh?.run().catch((error: unknown) => console.warn("Aktualisieren fehlgeschlagen", error));
    else if (command.type === "search") toggleSearch();
    else if (command.type === "settings") open(SETTINGS_ROUTE);
    else toggleSidebar();
  };

  // The title bar sits outside the navigator, so it gets what it can do from here. Set after every change of these two.
  useEffect(() => {
    useShellStore.getState().setChrome({ canGoBack, goBack, openSearch: toggleSearch, toggleSidebar });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the functions read the newest state when called
  }, [canGoBack, narrow]);

  useEffect(() => () => useShellStore.getState().setChrome(null), []);

  return { closeSearch: () => setSearching(false), collapsed: sidebarChoice ?? narrow, narrow, open, run, searching };
}
