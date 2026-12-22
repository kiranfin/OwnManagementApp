import { useEffect } from "react";
import { AppState } from "react-native";
import { openExternalApp } from "../utils/externalApps";
import { useLecturesActions } from "./useLecturesActions";
import { useScreenFocused } from "./useScreenFocused";

/** The backend answers from its store for 15 s after a sync, so a second question before that would bring nothing. */
export const SECOND_SYNC_MS = 16_000;

let studyOpened = false;

/** Opens KiranfinStudy on a lecture or subject and remembers it, so the way back asks twice. */
export function openStudy(path: string) {
  studyOpened = true;
  return openExternalApp("study", path);
}

/**
 * Asks Study for news when the screen becomes visible and when the app comes back to the front. After a return from
 * KiranfinStudy it asks once more a bit later, because the phone may still be sending the reading state at that moment.
 * A question that does not get through needs no message: the stored page stays and the next visit asks again.
 */
export function useLecturesSync(enabled: boolean) {
  const focused = useScreenFocused();
  const { mutate } = useLecturesActions().sync;

  useEffect(() => {
    if (!enabled || !focused) return undefined;
    let second: ReturnType<typeof setTimeout> | undefined;

    const ask = () => {
      mutate();
      if (!studyOpened) return;
      studyOpened = false;
      clearTimeout(second);
      second = setTimeout(() => mutate(), SECOND_SYNC_MS);
    };

    ask();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") ask();
    });

    return () => {
      subscription.remove();
      clearTimeout(second);
    };
  }, [enabled, focused, mutate]);
}
