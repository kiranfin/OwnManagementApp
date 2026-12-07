import { useRef, useState } from "react";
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

  const flushPendingOpen = () => {
    const todo = pendingOpen.current;
    pendingOpen.current = null;
    if (todo) onOpen(todo);
  };

  return {
    close: () => setOpen(false),
    day,
    /** Pass to the popup's onDismiss, it opens the todo that was tapped once the popup is gone. */
    flushPendingOpen,
    open,
    openDay: (next: Date) => {
      setDay(next);
      setOpen(true);
    },
    // The detail sheet is its own modal. iOS can't present it while the day popup is still animating out,
    // so there we wait for onDismiss; other platforms can swap right away.
    openTodo: (todo: Todo) => {
      pendingOpen.current = todo;
      setOpen(false);
      if (Platform.OS !== "ios") flushPendingOpen();
    },
    /** The day whose cell is highlighted, only while the popup is open. */
    selectedDay: open ? day : null
  };
}
