import { linkConfirmMessage } from "./WatchLinkPanel";

describe("linkConfirmMessage", () => {
  it("does not mention a type switch for a result of the same type", () => {
    expect(linkConfirmMessage({ mediaType: "SERIES" }, { mediaType: "SERIES" })).not.toContain("wird zu");
  });

  it("says the entry becomes the type of the result, so the backend does not reject it any more", () => {
    expect(linkConfirmMessage({ mediaType: "SERIES" }, { mediaType: "ANIME" })).toContain("Der Eintrag wird zu Anime (bisher Serie)");
  });
});
