import { useEffect, useRef } from "react";
import { AppState, InteractionManager } from "react-native";

/**
 * Runs `action` once the app is in front and no screen transition is running anymore. Returns a cancel function.
 * A link from the home screen arrives while the app is still coming to the front, and a sheet (an Android dialog)
 * opened in that moment is dropped without a trace.
 */
export function runWhenInFront(action: () => void) {
  let task: { cancel(): void } | null = null;
  const start = () => {
    task ??= InteractionManager.runAfterInteractions(action);
  };

  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") start();
  });
  if (AppState.currentState === "active") start();

  return () => {
    subscription.remove();
    task?.cancel();
  };
}

/** Runs `action` once for each new `trigger` (the params of a link such as the widget's "Todo anlegen"), see `runWhenInFront`. */
export function useLinkAction(trigger: object | null, action: () => void) {
  const handled = useRef<object | null>(null);
  const latest = useRef(action);

  useEffect(() => {
    latest.current = action;
  });

  useEffect(() => {
    if (!trigger || handled.current === trigger) return;
    return runWhenInFront(() => {
      handled.current = trigger;
      latest.current();
    });
  }, [trigger]);
}
