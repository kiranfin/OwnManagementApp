import { advancedSummary, draftOf, hasTimeout, isTargetValid, optionsFor, targetOf } from "./backendForm";

describe("target draft", () => {
  it("takes host and port apart and puts them back together", () => {
    expect(draftOf("minecraft", "mc.example.com:25565")).toEqual({ host: "mc.example.com", port: "25565", text: "" });
    expect(targetOf("minecraft", draftOf("minecraft", "mc.example.com:25565"))).toBe("mc.example.com:25565");
    expect(targetOf("tcp", draftOf("tcp", "[::1]:5432"))).toBe("[::1]:5432");
  });

  it("keeps one text for websites, units and containers", () => {
    expect(draftOf("http", "http://localhost:3000").text).toBe("http://localhost:3000");
    expect(targetOf("systemd", { host: "", port: "", text: " nginx.service " })).toBe("nginx.service");
  });
});

describe("isTargetValid", () => {
  it("follows the rules of the backend", () => {
    expect(isTargetValid("http", "http://127.0.0.1:3000/health")).toBe(true);
    expect(isTargetValid("http", "nonsense")).toBe(false);
    expect(isTargetValid("http", "ftp://example.com")).toBe(false);
    expect(isTargetValid("minecraft", "localhost:25565")).toBe(true);
    expect(isTargetValid("tcp", "localhost:")).toBe(false);
    expect(isTargetValid("tcp", "localhost:70000")).toBe(false);
    expect(isTargetValid("systemd", "nginx.service")).toBe(true);
    expect(isTargetValid("systemd", "-bad")).toBe(false);
    expect(isTargetValid("docker", "web_1")).toBe(true);
    expect(isTargetValid("docker", "bad name")).toBe(false);
  });
});

describe("options", () => {
  it("keeps only the settings of the kind and fills the defaults", () => {
    expect(optionsFor("http", undefined)).toEqual({ certWarnDays: 14, followRedirects: false });
    expect(optionsFor("http", { certWarnDays: 0, followRedirects: true, trackPlayers: false })).toEqual({ certWarnDays: 0, followRedirects: true });
    expect(optionsFor("minecraft", undefined)).toEqual({ trackPlayers: true });
    expect(optionsFor("docker", { restartWarnPerHour: 5 })).toEqual({ restartWarnPerHour: 5 });
    expect(optionsFor("tcp", { trackPlayers: true })).toEqual({});
  });

  it("sums the folded settings up per kind", () => {
    expect(advancedSummary("http", { certWarnDays: 14 }, "2xx", 5000)).toBe("Online jeder 2xx status, Timeout 5 s");
    expect(advancedSummary("minecraft", { trackPlayers: true }, "2xx", 3000)).toBe("Spielerzahl wird mitgeschrieben, Timeout 3 s");
    expect(advancedSummary("systemd", { restartWarnPerHour: 3 }, "2xx", 5000)).toBe("Warnt bei mehr als 3 Neustarts pro Stunde");
    expect(advancedSummary("tcp", {}, "2xx", 3000)).toBe("Timeout 3 s");
  });

  it("has a timeout only where something waits for an answer", () => {
    expect(hasTimeout("http")).toBe(true);
    expect(hasTimeout("docker")).toBe(false);
  });
});
