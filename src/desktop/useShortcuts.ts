import { useEffect, useRef } from "react";
import { Command, commandFor } from "./shortcuts";

/** Calls `run` for the keyboard shortcuts of the Windows app, also while somebody types into a field. */
export function useShortcuts(run: (command: Command) => void) {
  const latest = useRef(run);
  latest.current = run;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const command = commandFor(event);
      if (!command) return;
      // The webview would reload, print or open its own search for some of these.
      event.preventDefault();
      if (!event.repeat) latest.current(command);
    };

    // Capture phase: the web text inputs stop their key events from bubbling.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}
