import { useEffect, useRef } from "react";
import { useToastStore } from "../store/toast.store";

type Handler = () => void;

/** What Esc closes, the newest thing last. */
const handlers: Handler[] = [];

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.repeat) return;
  // An open `Dialog` is on top of everything here and closes itself.
  if (useToastStore.getState().dialogs.length > 0) return;

  const top = handlers[handlers.length - 1];
  if (!top) return;
  event.preventDefault();
  top();
}

/** While `active`, Esc calls `handler`, unless something opened later is on top. */
export function useEscape(active: boolean, handler: Handler) {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!active) return undefined;
    const entry = () => latest.current();
    // Capture phase: the web text inputs stop their key events from bubbling.
    if (handlers.length === 0) document.addEventListener("keydown", onKeyDown, true);
    handlers.push(entry);

    return () => {
      handlers.splice(handlers.indexOf(entry), 1);
      if (handlers.length === 0) document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [active]);
}
