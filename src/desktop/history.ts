import { CommonNavigationAction, NavigationRoute, ParamListBase, StackActionType, StackNavigationState, StackRouter, StackRouterOptions } from "@react-navigation/native";
import { isRootRoute } from "./routes";

/** Screens kept in the history. Every one stays mounted, so it must not grow without end. */
export const MAX_HISTORY = 20;

type Route = NavigationRoute<ParamListBase, string>;
type State = StackNavigationState<ParamListBase>;

function withRoutes(state: State, routes: Route[]): State {
  return { ...state, index: routes.length - 1, routes };
}

/** A start screen is there only once: opening it again brings the existing one (with its filters) to the front. */
function reuseRootScreen(before: State, after: State): State {
  const opened = after.routes[after.index];
  if (!opened || !isRootRoute(opened.name)) return after;

  const existing = before.routes.find((route) => route.name === opened.name && route.key !== opened.key);
  if (!existing) return after;

  const others = after.routes.filter((route) => route.key !== opened.key && route.key !== existing.key);
  return withRoutes(after, [...others, { ...existing, params: opened.params }]);
}

const trim = (state: State): State => (state.routes.length > MAX_HISTORY ? withRoutes(state, state.routes.slice(-MAX_HISTORY)) : state);

/**
 * The history of the Windows app: one stack over all screens. It behaves like the history of a browser (back goes to what was
 * open before, whatever module it was), so it keeps what the screens expect from a stack: fresh forms, `push` and `replace`.
 */
export function HistoryRouter(options: StackRouterOptions) {
  const stack = StackRouter(options);

  return {
    ...stack,
    getStateForAction(state: State, action: CommonNavigationAction | StackActionType, config: Parameters<typeof stack.getStateForAction>[2]) {
      // "Back to the top" means the start screen of the module here, not the very first screen of the history.
      if (action.type === "POP_TO_TOP") {
        const rootIndex = state.routes.slice(0, state.index).map((route) => isRootRoute(route.name)).lastIndexOf(true);
        return rootIndex < 0 ? stack.getStateForAction(state, action, config) : withRoutes(state, state.routes.slice(0, rootIndex + 1));
      }

      const next = stack.getStateForAction(state, action, config);
      if (!next || next.stale !== false) return next;
      return trim(action.type === "NAVIGATE" ? reuseRootScreen(state, next as State) : (next as State));
    }
  };
}
