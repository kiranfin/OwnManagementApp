import { isServiceKind, KIND_TILES, kindMeta } from "./checkKinds";

describe("checkKinds", () => {
  it("has four tiles and Dienst covers systemd and docker", () => {
    expect(KIND_TILES.map((kind) => kindMeta(kind).label)).toEqual(["Webseite", "Minecraft", "Port", "Dienst"]);
    expect(kindMeta("docker").label).toBe("Dienst");
    expect(kindMeta("docker").noun).toBe("Container");
  });

  it("tells unit and container kinds from address kinds", () => {
    expect(isServiceKind("systemd")).toBe(true);
    expect(isServiceKind("docker")).toBe(true);
    expect(isServiceKind("http")).toBe(false);
    expect(isServiceKind("minecraft")).toBe(false);
    expect(isServiceKind("tcp")).toBe(false);
  });
});
