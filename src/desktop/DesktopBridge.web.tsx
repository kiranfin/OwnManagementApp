import { useQueryClient } from "@tanstack/react-query";
import { emitTo, listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { useDesktopUpdate } from "../hooks/useDesktopUpdate";
import { isDesktop } from "../web/desktop";
import { createQuickTodo } from "./createQuickTodo";
import { QUICK_LABEL, QUICK_RESULT_EVENT, QUICK_TODO_EVENT, QuickTodo } from "./quickEntryEvents";

/** Sent by Rust while reminders are on, so a hidden window learns what changed on the phone. */
const REFRESH_EVENT = "reminders-refresh";
/** What the reminders are planned from. */
const REMINDER_ROOTS = ["todos", "household", "birthdays", "watchlist", "nutrition"];

function report(error: unknown) {
  console.warn("Verbindung zum Windows-Programm fehlgeschlagen", error);
}

/**
 * What the main window does for the parts of the Windows app outside of it: saves the todos of the quick entry, loads
 * the data of the reminders again and looks for updates. Mounted once at the app root. Renders nothing.
 */
export function DesktopBridge() {
  const queryClient = useQueryClient();
  // Looks for a new version from the start on, the settings show what it found.
  useDesktopUpdate();

  useEffect(() => {
    if (!isDesktop) return;

    const listening = [
      listen<QuickTodo>(QUICK_TODO_EVENT, ({ payload }) => {
        createQuickTodo(payload.text, queryClient)
          .then((error) => emitTo(QUICK_LABEL, QUICK_RESULT_EVENT, { error, id: payload.id }))
          .catch(report);
      }),
      listen(REFRESH_EVENT, () => {
        REMINDER_ROOTS.forEach((root) => void queryClient.invalidateQueries({ queryKey: [root] }));
      })
    ];

    return () => {
      listening.forEach((started) => void started.then((stop) => stop()).catch(report));
    };
  }, [queryClient]);

  return null;
}
