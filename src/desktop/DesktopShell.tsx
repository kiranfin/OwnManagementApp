import { NavigationHelpers, ParamListBase, StackNavigationState } from "@react-navigation/native";
import { PropsWithChildren, useState } from "react";
import { View } from "react-native";
import { TodoEditor } from "../components/todos/TodoEditor";
import { ContextMenu } from "./ContextMenu";
import { sectionOfRoute } from "./routes";
import { SearchTarget } from "./searchEntries";
import { SearchPalette } from "./SearchPalette";
import { PANEL_WIDTH, useShellStore } from "./shell.store";
import { Sidebar } from "./Sidebar";
import { useShellNavigation } from "./useShellNavigation";
import { useShortcuts } from "./useShortcuts";

type DesktopShellProps = PropsWithChildren<{
  navigation: NavigationHelpers<ParamListBase>;
  state: StackNavigationState<ParamListBase>;
}>;

/**
 * The window of a signed in user: the sidebar on the left, the page beside it. An open side panel narrows the page, in a
 * narrow window it floats over it. While a dialog is open the window behind it takes neither clicks nor focus.
 */
export function DesktopShell({ children, navigation, state }: DesktopShellProps) {
  const { closeSearch, collapsed, narrow, open, run, searching } = useShellNavigation(navigation, state.index > 0);
  const [todoId, setTodoId] = useState<string | null>(null);
  const overlays = useShellStore((shell) => shell.overlays);
  const panelOpen = overlays.some((overlay) => overlay.kind === "panel");
  const dialogOpen = overlays.some((overlay) => overlay.kind === "modal");
  useShortcuts(run);

  const choose = (target: SearchTarget) => {
    closeSearch();
    if (target.type === "command") run({ type: target.command });
    else if (target.type === "open") open(target.route, target.params);
    else setTodoId(target.todoId);
  };

  return (
    <>
      <div inert={dialogOpen || searching} style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <View className="min-w-0 flex-1 flex-row bg-paper">
          <Sidebar active={sectionOfRoute(state.routes[state.index].name)} collapsed={collapsed} onOpen={open} />
          <View className="min-w-0 flex-1 overflow-hidden rounded-tl-sm border-l border-t border-line bg-paper" role="main" style={{ marginRight: panelOpen && !narrow ? PANEL_WIDTH : 0 }}>
            {children}
          </View>
        </View>
      </div>
      {searching ? <SearchPalette onClose={closeSearch} onSelect={choose} /> : null}
      {todoId ? <TodoEditor onClose={() => setTodoId(null)} todoId={todoId} /> : null}
      <ContextMenu />
    </>
  );
}
