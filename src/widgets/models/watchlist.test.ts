import { WatchEpisode, WatchItem } from "../../types";
import { buildWatchlistWidgetView } from "./watchlist";

const NOW = new Date(2026, 11, 7, 9, 0, 0);

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});
afterEach(() => jest.useRealTimers());

const day = (offset: number) => new Date(2026, 11, 7 + offset, 12).toISOString();

function episode(number: number, watched: boolean, releaseDate: string | null = day(-30)): WatchEpisode {
  return { episodeNumber: number, id: `e${number}`, releaseDate, title: `E${number}`, watched, watchedAt: null };
}

function show(title: string, episodes: WatchEpisode[], patch: Partial<WatchItem> = {}): WatchItem {
  return {
    coverUrl: null,
    genres: [],
    id: title,
    mediaType: "SERIES",
    notes: null,
    platform: null,
    progress: null,
    rating: null,
    releaseDate: null,
    seasons: [{ episodes, id: "s", releaseDate: null, seasonNumber: 2, title: null }],
    status: "WATCHING",
    title,
    totalEpisodes: null,
    ...patch
  };
}

describe("buildWatchlistWidgetView", () => {
  const frieren = show("Frieren", [episode(4, true), episode(5, false, day(0)), episode(6, false, day(7))], { coverUrl: "https://example.org/f.jpg" });
  const severance = show("Severance", [episode(1, true), episode(2, false), episode(3, false)], { coverUrl: "/uploads/s.jpg" });
  const onePiece = show("One Piece", [episode(1122, true), episode(1123, false, day(1))]);
  const dune = show("Dune", [], { mediaType: "MOVIE", releaseDate: day(11), seasons: [], status: "PLANNED" });

  it("continues with the next episode that is out, new ones first", () => {
    const { continueRows } = buildWatchlistWidgetView([severance, frieren, onePiece]);
    expect(continueRows.map((row) => row.title)).toEqual(["Frieren", "Severance"]);
    expect(continueRows[0]).toMatchObject({ coverUrl: "https://example.org/f.jpg", episodeId: "e5", episodeLabel: "S2 E5", isNew: true, progressText: "1 von 3" });
    expect(continueRows[1]).toMatchObject({ coverUrl: null, isNew: false });
  });

  it("measures the progress as watched episodes of all", () => {
    expect(buildWatchlistWidgetView([severance]).continueRows[0].ratio).toBeCloseTo(1 / 3);
  });

  it("lists episodes and releases still to come by date", () => {
    const { upcomingRows } = buildWatchlistWidgetView([dune, onePiece, frieren]);
    expect(upcomingRows.map((row) => [row.label, row.when])).toEqual([
      ["One Piece E1123", "Morgen"],
      ["Dune, Film", "in 11 Tagen"]
    ]);
  });

  it("leaves finished and paused entries out", () => {
    const done = show("Fertig", [episode(1, false)], { status: "COMPLETED" });
    const view = buildWatchlistWidgetView([done]);
    expect(view.continueRows).toEqual([]);
    expect(view.upcomingRows).toEqual([]);
  });
});
