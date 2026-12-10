import { COC_API_URL, COC_APP_KEY } from "../config/externalServices";
import { CocCwl, CocPlayer, CocWar } from "../types";
import { pathTag } from "../utils/coc";
import { ApiError } from "./client";
import { externalRequest } from "./externalClient";

// The backend asks Supercell on a cold cache, the CoC Tracker app waits 15 seconds as well.
const COC_TIMEOUT_MS = 15_000;

/** Code of the error thrown when the build has no CoC key. */
export const COC_MISSING_KEY_CODE = "missingKey";

function get<T>(path: string, signal?: AbortSignal) {
  if (!COC_APP_KEY) throw new ApiError("CoC Zugang fehlt im Build", 401, COC_MISSING_KEY_CODE);
  return externalRequest<T>(COC_API_URL, path, { headers: { "X-App-Key": COC_APP_KEY }, signal, timeoutMs: COC_TIMEOUT_MS });
}

/** Calls of the CoC Tracker backend. Tags can be typed or stored, `pathTag` brings them into the form of the CoC Tracker app (no `#`). */
export const cocApi = {
  cwl: (clanTag: string, signal?: AbortSignal) => get<CocCwl>(`/v1/clans/${pathTag(clanTag)}/cwl`, signal),
  /** `warTag` is the tag of a CWL war from the group's `current` or `next` pointer. */
  cwlWar: (warTag: string, signal?: AbortSignal) => get<CocWar>(`/v1/cwl/wars/${pathTag(warTag)}`, signal),
  player: (tag: string, signal?: AbortSignal) => get<CocPlayer>(`/v1/players/${pathTag(tag)}`, signal),
  war: (clanTag: string, signal?: AbortSignal) => get<CocWar>(`/v1/clans/${pathTag(clanTag)}/war`, signal)
};
