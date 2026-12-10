import { ApiError } from "../api/client";
import { cocApi } from "../api/coc.api";
import { CocCwl, CocWar } from "../types";
import { loadCocWar } from "./useCoc";

jest.mock("../api/coc.api", () => ({ cocApi: { cwl: jest.fn(), cwlWar: jest.fn(), player: jest.fn(), war: jest.fn() } }));

const api = cocApi as jest.Mocked<typeof cocApi>;

const side = { destructionPercentage: 0, members: [], name: "A", stars: 0, tag: "#2CC0" };
const war = (state: CocWar["state"]): CocWar => ({ attacksPerMember: 2, clan: side, endTime: null, fetchedAt: "", opponent: side, startTime: null, state, teamSize: 15 });
const notInWar = () => new ApiError("not in war", 404, "notInWar");

describe("loadCocWar", () => {
  beforeEach(() => jest.resetAllMocks());

  it("returns the normal war without asking for CWL", async () => {
    api.war.mockResolvedValue(war("inWar"));

    await expect(loadCocWar("2CC0")).resolves.toEqual({ cwlRound: null, war: war("inWar") });
    expect(api.cwl).not.toHaveBeenCalled();
  });

  it("falls back to the running CWL war and reports its round", async () => {
    api.war.mockRejectedValue(notInWar());
    api.cwl.mockResolvedValue({ current: { round: 3, warTag: "#8GGG" }, fetchedAt: "", next: null } satisfies CocCwl);
    api.cwlWar.mockResolvedValue(war("inWar"));

    await expect(loadCocWar("2CC0")).resolves.toEqual({ cwlRound: 3, war: war("inWar") });
    expect(api.cwlWar).toHaveBeenCalledWith("#8GGG", undefined);
  });

  it("uses the war in preparation when no round is running", async () => {
    api.war.mockResolvedValue(war("notInWar"));
    api.cwl.mockResolvedValue({ current: null, fetchedAt: "", next: { round: 4, warTag: "#8GGP" } });
    api.cwlWar.mockResolvedValue(war("preparation"));

    await expect(loadCocWar("2CC0")).resolves.toMatchObject({ cwlRound: 4 });
  });

  it("treats no war and no CWL as a normal result", async () => {
    api.war.mockRejectedValue(notInWar());
    api.cwl.mockRejectedValue(notInWar());

    await expect(loadCocWar("2CC0")).resolves.toBeNull();
  });

  it("treats a CWL group without a war of the clan as no war", async () => {
    api.war.mockRejectedValue(notInWar());
    api.cwl.mockResolvedValue({ current: null, fetchedAt: "", next: null });

    await expect(loadCocWar("2CC0")).resolves.toBeNull();
  });

  it("keeps other errors such as a private war log", async () => {
    api.war.mockRejectedValue(new ApiError("private", 403, "privateWarLog"));

    await expect(loadCocWar("2CC0")).rejects.toMatchObject({ code: "privateWarLog" });
  });
});
