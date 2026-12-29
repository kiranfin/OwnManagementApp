import { useLectures } from "../../hooks/useLectures";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { useLecturesSync } from "../../hooks/useLecturesSync";
import { useClockTick } from "../../hooks/useScreenTimers";

/** What is over, read or new depends on the clock, so the page redraws once a minute. */
const TICK_MS = 60_000;

/** The stored page, the sync with KiranfinStudy and reloading, the same on the phone and in the Windows app. */
export function useLecturesScreen() {
  useClockTick(TICK_MS);
  const lectures = useLectures();
  const view = lectures.data;
  useLecturesSync(Boolean(view?.connection));
  const { sync } = useLecturesActions();
  // Best effort: when the question to Study cannot even be sent, the stored page is reloaded and shows the stale line.
  const refresh = () => sync.mutateAsync().catch(() => lectures.refetch());

  return { lectures, refresh, sync, view };
}
