import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";
import { Todo } from "../types";

/**
 * State of the day popup of a todo calendar: which day it shows, whether it is open, and the hand over
 * from the popup to the todo detail sheet.
 */
export function useTodoDayPopup(onOpen: (todo: Todo) => void) {
  const [day, setDay] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);
  const pendingOpen = useRef<Todo | null>(null);
  /** The todo sheet was opened from the popup, so closing it brings the popup back. */
  const cameFromPopup = useRef(false);

  const flushPendingOpen = () => {
    const todo = pendingOpen.current;
    pendingOpen.current = null;
    if (todo) onOpen(todo);
  };

  // Stable, so the memoized calendar pages are not rendered again when the popup state changes.
  const openDay = useCallback((next: Date) => {
    cameFromPopup.current = false;
    setDay(next);
    setOpen(true);
  }, []);

  return {
    close: () => setOpen(false),
    day,
    /** Pass to the popup's onDismiss, it opens the todo that was tapped once the popup is gone. */
    flushPendingOpen,
    open,
    openDay,
    // The detail sheet is its own modal. iOS can't present it while the day popup is still animating out,
    // so there we wait for onDismiss; other platforms can swap right away.
    openTodo: (todo: Todo) => {
      pendingOpen.current = todo;
      cameFromPopup.current = true;
      setOpen(false);
      if (Platform.OS !== "ios") flushPendingOpen();
    },
    /** Call when the todo sheet closed: the day popup the todo was opened from comes back. */
    returnToPopup: () => {
      if (!cameFromPopup.current) return;
      cameFromPopup.current = false;
      setOpen(true);
    },
    /** The day whose cell is highlighted, only while the popup is open. */
    selectedDay: open ? day : null
  };
}
