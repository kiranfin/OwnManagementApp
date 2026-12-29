import { useQueryClient } from "@tanstack/react-query";
import { useCoc } from "../../hooks/useCoc";
import { useClockTick } from "../../hooks/useScreenTimers";
import { useIsOnline } from "../../offline/network";
import { useCocStore } from "../../store/coc.store";

const MINUTE_TICK_MS = 30_000;

/** The player, the war and what the header says about them, the same on the phone and in the Windows app. */
export function useCocScreen() {
  const queryClient = useQueryClient();
  const clearPlayer = useCocStore((state) => state.clear);
  const coc = useCoc();
  const { player, playerTag, summary } = coc;
  const isOnline = useIsOnline();
  useClockTick(MINUTE_TICK_MS);

  const profile = summary?.profile;
  const subtitle = profile ? [profile.name, profile.clanName].filter(Boolean).join(", ") : playerTag ? undefined : "Nicht verbunden";
  const fetchedAt = player.data?.fetchedAt;
  const offline = Boolean(fetchedAt) && (!isOnline || player.isError);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["coc"] });

  return { clearPlayer, coc, fetchedAt, offline, playerTag, refresh, subtitle };
}
