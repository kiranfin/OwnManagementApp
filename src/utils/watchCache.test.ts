import { WatchEpisode, WatchItem, WatchSeason } from "../types";
import { addEpisodeTo, addSeasonTo, dropEpisode, dropSeason, putEpisode, setEpisodeWatched } from "./watchCache";

const episode = (id: string, episodeNumber: number, watched = false): WatchEpisode => ({ episodeNumber, id, releaseDate: null, title: id, watched, watchedAt: null });
const season = (id: string, seasonNumber: number, episodes: WatchEpisode[]): WatchSeason => ({ episodes, id, releaseDate: null, seasonNumber, title: null });
const item = (id: string, seasons: WatchSeason[]): WatchItem => ({
  coverUrl: null,
  genres: [],
  id,
  mediaType: "SERIES",
  notes: null,
  platform: null,
  progress: null,
  rating: null,
  releaseDate: null,
  seasons,
  status: "WATCHING",
  title: id,
  totalEpisodes: null
});

const NOW = new Date("2026-12-18T10:00:00.000Z");

function library() {
  return [item("a", [season("a1", 1, [episode("e1", 1), episode("e2", 2)])]), item("b", [season("b1", 1, [episode("e3", 1)])])];
}

describe("watchCache", () => {
  it("marks one episode as watched and leaves the other items untouched", () => {
    const before = library();
    const after = setEpisodeWatched(before, "e2", true, NOW);

    expect(after[0].seasons[0].episodes[1]).toMatchObject({ watched: true, watchedAt: NOW.toISOString() });
    expect(after[0].seasons[0].episodes[0].watched).toBe(false);
    expect(after[1]).toBe(before[1]);
  });

  it("clears the time when an episode is unmarked", () => {
    const marked = setEpisodeWatched(library(), "e1", true, NOW);
    expect(setEpisodeWatched(marked, "e1", false, NOW)[0].seasons[0].episodes[0]).toMatchObject({ watched: false, watchedAt: null });
  });

  it("puts the answer of the backend in place of the optimistic episode", () => {
    const answer = { ...episode("e1", 1, true), watchedAt: "2026-12-18T10:00:05.000Z" };
    expect(putEpisode(setEpisodeWatched(library(), "e1", true, NOW), answer)[0].seasons[0].episodes[0].watchedAt).toBe(answer.watchedAt);
  });

  it("drops an episode and a season", () => {
    expect(dropEpisode(library(), "e1")[0].seasons[0].episodes.map((entry) => entry.id)).toEqual(["e2"]);
    expect(dropSeason(library(), "b1")[1].seasons).toEqual([]);
  });

  it("inserts a new season and a new episode nested in order", () => {
    const withSeason = addSeasonTo([item("a", [season("a2", 2, [])])], "a", season("a1", 1, []));
    expect(withSeason[0].seasons.map((entry) => entry.seasonNumber)).toEqual([1, 2]);

    const withEpisode = addEpisodeTo(library(), "a1", episode("e0", 0));
    expect(withEpisode[0].seasons[0].episodes.map((entry) => entry.id)).toEqual(["e0", "e1", "e2"]);
  });

  it("does not insert twice when a reload already brought the answer", () => {
    expect(addEpisodeTo(library(), "a1", episode("e2", 2))[0].seasons[0].episodes).toHaveLength(2);
  });
});
