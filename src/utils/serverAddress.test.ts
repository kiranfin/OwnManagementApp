import { toApiUrl } from "./serverAddress";

describe("toApiUrl", () => {
  it("adds https and the api path", () => {
    expect(toApiUrl(" Example.com ")).toBe("https://example.com/api");
    expect(toApiUrl("https://example.com/api/")).toBe("https://example.com/api");
  });

  it("keeps a port and a prefix", () => {
    expect(toApiUrl("example.com:8443/own/")).toBe("https://example.com:8443/own/api");
  });

  it("allows http only for the own PC", () => {
    expect(toApiUrl("http://localhost:3000")).toBe("http://localhost:3000/api");
    expect(toApiUrl("http://example.com")).toBeNull();
  });

  it("refuses what is no address", () => {
    for (const input of ["", "  ", "server", "exa mple.com", "https://user@example.com", "ftp://example.com", "example.com?x=1"]) {
      expect(toApiUrl(input)).toBeNull();
    }
  });
});
