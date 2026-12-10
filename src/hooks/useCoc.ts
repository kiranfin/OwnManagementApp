import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/client";
import { cocApi } from "../api/coc.api";
import { useCocStore } from "../store/coc.store";
import { CocPlayer, CocWarResult } from "../types";
import { cocSummary } from "../utils/coc";
import { useFocusedPollInterval } from "./useScreenTimers";

const PLAYER_STALE_MS = 5 * 60 * 1000;
const WAR_POLL_MS = 2 * 60 * 1000;

function hasCode(error: unknown, code: string) {
  return error instanceof ApiError && error.code === code;
}

/**
 * The war of a clan: the normal war first, then the current CWL war. "No war" is a normal result (null), not an error.
 * A private war log stays an error, the screen shows "Kriegslog ist privat".
 */
export async function loadCocWar(clanTag: string, signal?: AbortSignal): Promise<CocWarResult | null> {
  try {
    const war = await cocApi.war(clanTag, signal);
    if (war.state !== "notInWar") return { cwlRound: null, war };
  } catch (error) {
    if (!hasCode(error, "notInWar")) throw error;
  }

  try {
    const group = await cocApi.cwl(clanTag, signal);
    const pointer = group.current ?? group.next;
    if (!pointer) return null;
    return { cwlRound: pointer.round, war: await cocApi.cwlWar(pointer.warTag, signal) };
  } catch (error) {
    if (hasCode(error, "notInWar")) return null;
    throw error;
  }
}

/** Short profile of the saved player. Kept on the device, so it shows offline with "Stand ...". */
export function useCocPlayer() {
  const playerTag = useCocStore((state) => state.playerTag);

  return useQuery({
    enabled: Boolean(playerTag),
    queryFn: ({ signal }) => cocApi.player(playerTag ?? "", signal),
    queryKey: ["coc", "player", playerTag],
    staleTime: PLAYER_STALE_MS
  });
}

/** Running war of the player's clan, polled every 2 minutes while the screen is visible. Live data, not kept on disk. */
export function useCocWar(clanTag: string | null | undefined) {
  const pollInterval = useFocusedPollInterval(WAR_POLL_MS);

  return useQuery({
    enabled: Boolean(clanTag),
    queryFn: ({ signal }) => loadCocWar(clanTag ?? "", signal),
    queryKey: ["coc", "war", clanTag],
    refetchInterval: pollInterval,
    staleTime: WAR_POLL_MS
  });
}

/** Looks a typed tag up and, when the player exists, keeps it for the module. Used by the connect form. */
export function useCocPlayerCheck() {
  return useMutation({ mutationFn: (tag: string) => cocApi.player(tag) });
}

/** Saves a checked player and puts it into the cache, so the screen shows it without a second request. */
export function useSaveCocPlayer() {
  const queryClient = useQueryClient();
  const setPlayerTag = useCocStore((state) => state.setPlayerTag);

  return (player: CocPlayer) => {
    const tag = player.tag.replace(/^#/, "");
    queryClient.setQueryData(["coc", "player", tag], player);
    setPlayerTag(tag);
  };
}

/** Player, war and the view model for the CoC screen and the Heute card. */
export function useCoc() {
  const playerTag = useCocStore((state) => state.playerTag);
  const player = useCocPlayer();
  const war = useCocWar(player.data?.clan?.tag);
  const summary = player.data ? cocSummary(player.data, war.data ?? null, new Date()) : null;

  return { player, playerTag, summary, war };
}
