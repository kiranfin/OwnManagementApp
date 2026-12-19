import { useIsFocused } from "@react-navigation/native";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { LiveEvent } from "../live/liveConnection";
import { liveSocket } from "../live/liveSocket";

/**
 * Listens for one kind of event from the backend while the screen is visible, and keeps the live socket open for that
 * time. A hidden screen lets go, so the last one closes the socket. The handler may change on every render.
 */
export function useLiveEvent<Event extends LiveEvent>(type: Event["type"], handler: (event: Event) => void) {
  const focused = useIsFocused();
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!focused) return undefined;

    const release = liveSocket.acquire();
    const unsubscribe = liveSocket.subscribe(type, (event) => latest.current(event as Event));

    return () => {
      unsubscribe();
      release();
    };
  }, [focused, type]);
}

/** Whether the live socket is up right now. While it is, polling can be slow. */
export function useLiveStatus(): boolean {
  return useSyncExternalStore(liveSocket.onStatus, liveSocket.isUp);
}
