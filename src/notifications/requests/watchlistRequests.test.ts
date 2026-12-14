import { WatchEpisode, WatchItem, WatchSeason } from "../../types";
import { buildWatchlistRequests, MAX_WATCH_NOTIFICATIONS } from "./watchlistRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

const now = new Date(2026, 11, 7, 9, 0);

function episode(overrides: Partial<WatchEpisode>): WatchEpisode {
  return { episodeNumber: 1, id: "e1", releaseDate: null, title: "Pilot", watched: false, watchedAt: null, ...overrides };
}

function season(overrides: Partial<WatchSeason>): WatchSeason {
  return { episodes: [], id: "s1", releaseDate: null, seasonNumber: 1, title: null, ...overrides };
}

function item(overrides: Partial<WatchItem>): WatchItem {
  return {
    coverUrl: null,
    genres: [],
    id: "w1",
    mediaType: "SERIES",
    notes: null,
    platform: null,
    progress: null,
    rating: null,
    releaseDate: null,
    seasons: [],
    status: "WATCHING",
    title: "Severance",
    totalEpisodes: null,
    ...overrides
  };
}

function titles(items: WatchItem[]) {
  return buildWatchlistRequests(items, "18:00", now).map((request) => request.content.title);
}

describe("buildWatchlistRequests", () => {
  it("announces a single new episode with season, number and title", () => {
    const watch = item({ seasons: [season({ episodes: [episode({ episodeNumber: 5, releaseDate: "2026-12-08T00:00:00.000Z", title: "Chikhai Bardo" })], seasonNumber: 2 })] });
    const [request] = buildWatchlistRequests([watch], "18:00", now);

    expect(request.content.title).toBe("Neue Folge von Severance");
    expect(request.content.body).toBe("Staffel 2, Folge 5 ist da: Chikhai Bardo");
    expect(request.content.categoryIdentifier).toBe("watch-episode");
    expect(request.content.data).toMatchObject({ episodeId: "e1" });
    expect(request.identifier).toBe("watch-w1-2026-12-08");
    expect(request.content.data).toMatchObject({ itemId: "w1", module: "watchlist" });
  });

  it("groups several episodes of one day into one notification", () => {
    const releaseDate = "2026-12-08T00:00:00.000Z";
    const watch = item({
      seasons: [season({ episodes: [episode({ episodeNumber: 2, id: "e2", releaseDate }), episode({ episodeNumber: 1, id: "e1", releaseDate })] })]
    });
    const requests = buildWatchlistRequests([watch], "18:00", now);

    expect(requests).toHaveLength(1);
    expect(requests[0].content.title).toBe("2 neue Folgen von Severance");
    expect(requests[0].content.body).toBe("S1 E1, S1 E2");
    // Several episodes at once: no single one to mark, so no button.
    expect(requests[0].content.categoryIdentifier).toBeUndefined();
  });

  it("skips watched episodes, finished and dropped items", () => {
    const watched = item({ seasons: [season({ episodes: [episode({ releaseDate: "2026-12-08T00:00:00.000Z", watched: true })] })] });
    const completed = item({ id: "w2", releaseDate: "2026-12-08T00:00:00.000Z", status: "COMPLETED" });
    const dropped = item({ id: "w3", releaseDate: "2026-12-08T00:00:00.000Z", status: "DROPPED" });

    expect(titles([watched, completed, dropped])).toEqual([]);
  });

  it("announces a season start only when the season has no dated episodes", () => {
    const releaseDate = "2026-12-10T00:00:00.000Z";
    const undated = item({ seasons: [season({ releaseDate, seasonNumber: 3 })] });
    const dated = item({ id: "w2", seasons: [season({ episodes: [episode({ releaseDate })], releaseDate, seasonNumber: 3 })] });

    expect(titles([undated])).toEqual(["Staffel 3 von Severance startet heute"]);
    expect(titles([dated])).toEqual(["Neue Folge von Severance"]);
  });

  it("announces the start of an item without seasons and names the platform", () => {
    const film = item({ mediaType: "MOVIE", platform: "Netflix", releaseDate: "2026-12-09T00:00:00.000Z", title: "Dune 3" });
    const [request] = buildWatchlistRequests([film], "18:00", now);

    expect(request.content.title).toBe("Dune 3 erscheint heute");
    expect(request.content.body).toBe("Auf Netflix.");
  });

  it("ignores the item date when it has seasons", () => {
    const watch = item({ releaseDate: "2026-12-09T00:00:00.000Z", seasons: [season({})] });
    expect(titles([watch])).toEqual([]);
  });

  it("only schedules moments in the future", () => {
    const today = item({ releaseDate: "2026-12-07T00:00:00.000Z" });

    expect(buildWatchlistRequests([today], "18:00", now)).toHaveLength(1);
    expect(buildWatchlistRequests([today], "08:00", now)).toHaveLength(0);
  });

  it("uses the reminder time of day and falls back to 18:00 for invalid input", () => {
    const film = item({ releaseDate: "2026-12-09T00:00:00.000Z" });
    const [custom] = buildWatchlistRequests([film], "7:30", now);
    const [fallback] = buildWatchlistRequests([film], "abc", now);

    expect(custom.trigger).toMatchObject({ date: new Date(2026, 11, 9, 7, 30) });
    expect(fallback.trigger).toMatchObject({ date: new Date(2026, 11, 9, 18, 0) });
  });

  it("keeps the nearest releases when there are too many", () => {
    const many = Array.from({ length: MAX_WATCH_NOTIFICATIONS + 5 }, (_, index) =>
      item({ id: `w${index}`, releaseDate: new Date(Date.UTC(2026, 11, 8 + index)).toISOString() })
    );
    const requests = buildWatchlistRequests(many, "18:00", now);

    expect(requests).toHaveLength(MAX_WATCH_NOTIFICATIONS);
    expect(requests[0].identifier).toBe("watch-w0-2026-12-08");
  });
});
