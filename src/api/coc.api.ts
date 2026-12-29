import { useAuthStore } from "../store/auth.store";
import { CocCwl, CocPlayer, CocWar } from "../types";
import { pathTag } from "../utils/coc";
import { apiRequest } from "./client";

// The CoC backend asks Supercell on a cold cache, the CoC Tracker app waits 15 seconds as well.
const COC_TIMEOUT_MS = 15_000;

function get<T>(path: string, signal?: AbortSignal) {
  return apiRequest<T>(`/coc${path}`, { signal, timeoutMs: COC_TIMEOUT_MS, token: useAuthStore.getState().accessToken });
}

/** Calls of the CoC Tracker backend, passed through by the own backend. Tags can be typed or stored, `pathTag` brings them into the form of the CoC Tracker app (no `#`). */
export const cocApi = {
  cwl: (clanTag: string, signal?: AbortSignal) => get<CocCwl>(`/v1/clans/${pathTag(clanTag)}/cwl`, signal),
  /** `warTag` is the tag of a CWL war from the group's `current` or `next` pointer. */
  cwlWar: (warTag: string, signal?: AbortSignal) => get<CocWar>(`/v1/cwl/wars/${pathTag(warTag)}`, signal),
  player: (tag: string, signal?: AbortSignal) => get<CocPlayer>(`/v1/players/${pathTag(tag)}`, signal),
  war: (clanTag: string, signal?: AbortSignal) => get<CocWar>(`/v1/clans/${pathTag(clanTag)}/war`, signal)
};
