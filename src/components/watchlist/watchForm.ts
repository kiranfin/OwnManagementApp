import { CreateWatchItemInput, WatchCoverUpload, WatchLookupResult } from "../../api/watchlist.api";
import { MediaType, WatchItem, WatchStatus } from "../../types";
import { isUploadedCover } from "../../utils/watchCover";
import { toApiDate, toDateInput, toNumber } from "../../utils/watchlist";

export type WatchItemForm = {
  /** Link or backend path of the current cover, empty when there is none. */
  coverUrl: string;
  /** Image chosen in this form, uploaded after the entry is saved. */
  coverUpload: WatchCoverUpload | null;
  /** Id of the database entry picked in the online search (`TVMAZE:123`), empty for manual entries. Sent on create only. */
  externalId: string;
  genres: string[];
  mediaType: MediaType;
  notes: string;
  platform: string;
  rating: string;
  releaseDate: string;
  status: WatchStatus;
  title: string;
};

export type SeasonForm = { releaseDate: string; seasonNumber: string; title: string };

export type EpisodeForm = { episodeNumber: string; releaseDate: string; title: string };

export const emptyItemForm: WatchItemForm = {
  coverUpload: null,
  coverUrl: "",
  externalId: "",
  genres: [],
  mediaType: "ANIME",
  notes: "",
  platform: "",
  rating: "",
  releaseDate: "",
  status: "PLANNED",
  title: ""
};

export const emptySeasonForm: SeasonForm = { releaseDate: "", seasonNumber: "", title: "" };

export const emptyEpisodeForm: EpisodeForm = { episodeNumber: "", releaseDate: "", title: "" };

export function formFromItem(item: WatchItem): WatchItemForm {
  return {
    coverUpload: null,
    coverUrl: item.coverUrl ?? "",
    externalId: item.externalId ?? "",
    genres: item.genres ?? [],
    mediaType: item.mediaType,
    notes: item.notes ?? "",
    platform: item.platform ?? "",
    rating: item.rating ? `${item.rating}` : "",
    releaseDate: toDateInput(item.releaseDate),
    status: item.status,
    title: item.title
  };
}

export function toItemInput(form: WatchItemForm): CreateWatchItemInput {
  const cover = form.coverUrl.trim();

  return {
    // An uploaded image is sent separately. An unchanged uploaded cover is not sent at all, an empty field removes the cover.
    coverUrl: form.coverUpload || isUploadedCover(cover) ? undefined : cover || null,
    genres: form.genres,
    mediaType: form.mediaType,
    notes: form.notes.trim() || undefined,
    platform: form.platform.trim() || undefined,
    rating: toNumber(form.rating),
    releaseDate: toApiDate(form.releaseDate),
    status: form.status,
    title: form.title.trim()
  };
}

/** The body of a create: the update fields plus the database entry, which links the new entry for the sync. */
export function toCreateInput(form: WatchItemForm): CreateWatchItemInput {
  return { ...toItemInput(form), ...(form.externalId ? { externalId: form.externalId } : {}) };
}

/** Fills the form with a movie, series or anime picked from the online search. */
export function formFromLookup(form: WatchItemForm, result: WatchLookupResult): WatchItemForm {
  return {
    ...form,
    coverUpload: result.coverUrl ? null : form.coverUpload,
    coverUrl: result.coverUrl ?? (form.coverUpload ? "" : form.coverUrl),
    externalId: result.id,
    genres: result.genres,
    mediaType: result.mediaType,
    platform: result.platform ?? form.platform,
    releaseDate: toDateInput(result.releaseDate),
    title: result.title
  };
}
