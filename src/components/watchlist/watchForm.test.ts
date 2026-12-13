import { WatchLookupResult } from "../../api/watchlist.api";
import { WatchItem } from "../../types";
import { emptyItemForm, formFromItem, formFromLookup, toCreateInput, toItemInput } from "./watchForm";

const result: WatchLookupResult = {
  coverUrl: "https://example.org/cover.jpg",
  genres: ["Drama"],
  id: "TVMAZE:169",
  mediaType: "SERIES",
  needsDetails: false,
  originalTitle: null,
  platform: "Netflix",
  releaseDate: "2008-01-20",
  source: "TVMAZE",
  title: "Breaking Bad",
  totalEpisodes: null,
  year: 2008
};

describe("watch form and the database link", () => {
  it("takes the database id of a picked search result and sends it on create only", () => {
    const form = formFromLookup(emptyItemForm, result);

    expect(form.externalId).toBe("TVMAZE:169");
    expect(toCreateInput(form)).toMatchObject({ externalId: "TVMAZE:169", title: "Breaking Bad" });
    expect(toItemInput(form)).not.toHaveProperty("externalId");
  });

  it("leaves manual entries without a link", () => {
    expect(toCreateInput({ ...emptyItemForm, title: "Eigener Film" })).not.toHaveProperty("externalId");
  });

  it("keeps the link of a stored entry in the form without sending it again on update", () => {
    const item = { externalId: "ANILIST:21", genres: [], mediaType: "ANIME", status: "WATCHING", title: "One Piece" } as unknown as WatchItem;

    expect(formFromItem(item).externalId).toBe("ANILIST:21");
    expect(toItemInput(formFromItem(item))).not.toHaveProperty("externalId");
  });
});
