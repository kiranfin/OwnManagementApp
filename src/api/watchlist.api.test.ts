import { apiRequest } from "./client";
import { WatchLookupResult, watchlistApi } from "./watchlist.api";

jest.mock("./client", () => ({ apiRequest: jest.fn().mockResolvedValue({}) }));

const result: WatchLookupResult = {
  coverUrl: "https://img.example/poster.jpg",
  genres: ["Krimi"],
  id: "TVMAZE:44933",
  mediaType: "SERIES",
  needsDetails: false,
  originalTitle: null,
  platform: "Netflix",
  releaseDate: "2020-05-01",
  source: "TVMAZE",
  title: "Beispiel",
  totalEpisodes: 12,
  year: 2020
};

describe("watchlistApi.link", () => {
  beforeEach(() => jest.clearAllMocks());

  it("sends the release date as a full timestamp, a plain day made the backend answer 500", async () => {
    await watchlistApi.link("token", "item-1", result);

    const [path, options] = (apiRequest as jest.Mock).mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(path).toBe("/watchlist/item-1/link");
    expect(options.body).toMatchObject({ externalId: "TVMAZE:44933", releaseDate: "2020-05-01T00:00:00.000Z", totalEpisodes: 12 });
  });

  it("leaves out what the result does not know", async () => {
    await watchlistApi.link("token", "item-1", { ...result, coverUrl: null, genres: [], platform: null, releaseDate: null, totalEpisodes: null });

    const [, options] = (apiRequest as jest.Mock).mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body.releaseDate).toBeUndefined();
    expect(options.body.genres).toBeUndefined();
    expect(options.body.coverUrl).toBeUndefined();
  });
});
