import { makeCheck, makeService } from "../test/serverFixtures";
import { checkSchedule, detailRows, detailStats, playerNames } from "./serviceDetails";

const NOW = new Date("2026-12-16T12:00:00Z").getTime();
const daysFromNow = (days: number) => new Date(NOW + days * 86_400_000).toISOString();

describe("detailStats", () => {
  it("shows players, uptime and ping for Minecraft", () => {
    const service = makeService({ kind: "minecraft", lastCheck: makeCheck({ latencyMs: 12 }, { players: { online: 2, max: 20 } }), uptime24h: 99.9 });
    expect(detailStats(service)).toEqual([
      { label: "Spieler", value: "2 / 20" },
      { label: "Uptime 24 h", value: "99,9 %" },
      { label: "Ping", value: "12 ms" }
    ]);
  });

  it("shows uptime, restarts and RAM for a unit", () => {
    const service = makeService({ kind: "systemd", lastCheck: makeCheck({}, { memoryBytes: 84 * 1024 * 1024, restarts: 7 }), uptime24h: 100 });
    expect(detailStats(service).map((stat) => stat.value)).toEqual(["100,0 %", "7", "84 MB"]);
  });

  it("shows the connection time for a port and the mean answer time for a website", () => {
    const port = makeService({ kind: "tcp", lastCheck: makeCheck({ latencyMs: 2 }), uptime7d: 99 });
    expect(detailStats(port).map((stat) => stat.label)).toEqual(["Uptime 24 h", "7 Tage", "Verbindung"]);
    expect(detailStats(port)[2].value).toBe("2 ms");
    expect(detailStats(makeService({ avgLatency24h: 52 }))[2]).toEqual({ label: "Ø Antwort", value: "52 ms" });
  });

  it("says Neu and k. A. while there is nothing yet", () => {
    expect(detailStats(makeService()).map((stat) => stat.value)).toEqual(["Neu", "Neu", "k. A."]);
  });
});

describe("detailRows", () => {
  it("shows address, certificate and redirect of a website", () => {
    const service = makeService({
      lastCheck: makeCheck({}, { certExpiresAt: daysFromNow(84), redirectedTo: "https://kiranfin.de/" }),
      options: { followRedirects: true },
      target: "http://kiranfin.de"
    });
    const rows = detailRows(service, NOW);
    expect(rows[0]).toEqual({ label: "Adresse", value: "http://kiranfin.de" });
    expect(rows[1].label).toBe("Zertifikat");
    expect(rows[1].value).toMatch(/^noch 84 Tage, bis \d\d\.\d\d\.$/);
    expect(rows[2]).toEqual({ label: "Weiterleitung", value: "https://kiranfin.de/, wird gefolgt" });
  });

  it("shows version, MOTD and the players of a Minecraft server", () => {
    const service = makeService({
      kind: "minecraft",
      lastCheck: makeCheck({}, { motd: "Willkommen", players: { max: 20, online: 20, sample: ["Kiranfin", "Lukas"] }, version: "Paper 1.8.8" }),
      target: "localhost:25565"
    });
    expect(detailRows(service, NOW)).toEqual([
      { label: "Adresse", value: "localhost:25565" },
      { label: "Version", value: "Paper 1.8.8" },
      { label: "MOTD", value: "Willkommen" },
      { label: "Gerade online", value: "Kiranfin, Lukas und 18 mehr" }
    ]);
  });

  it("shows what a port checks and the unit or container with its start", () => {
    expect(detailRows(makeService({ kind: "tcp", target: "localhost:5432" }), NOW)[1]).toEqual({ label: "Prüfung", value: "Nimmt der Port Verbindungen an" });
    const since = new Date(NOW - 3 * 86_400_000).toISOString();
    const unit = makeService({ kind: "systemd", lastCheck: makeCheck({}, { activeSince: since }), target: "nginx.service" });
    expect(detailRows(unit, NOW)).toEqual([
      { label: "Unit", value: "nginx.service" },
      { label: "Art", value: "systemd" },
      { label: "Aktiv seit", value: "3 Tagen" }
    ]);
    const container = makeService({ kind: "docker", lastCheck: makeCheck({}, { image: "nginx:1.27" }), target: "web" });
    expect(detailRows(container, NOW).map((row) => row.label)).toEqual(["Container", "Art", "Image"]);
  });
});

describe("playerNames", () => {
  it("lists the names and counts the rest", () => {
    expect(playerNames(["A", "B"], 20)).toBe("A, B und 18 mehr");
    expect(playerNames(["A", "B", "C"], 3)).toBe("A, B und C");
    expect(playerNames(["A"], 1)).toBe("A");
    expect(playerNames([], 4)).toBeNull();
  });
});

describe("checkSchedule", () => {
  it("tells what counts and when it warns per kind", () => {
    expect(checkSchedule(makeService())).toBe("Jede Minute, online bei jedem 2xx Status");
    expect(checkSchedule(makeService({ kind: "minecraft", options: { trackPlayers: true } }))).toBe("Jede Minute, mit Spielerzahl");
    expect(checkSchedule(makeService({ kind: "tcp", timeoutMs: 3000 }))).toBe("Jede Minute, Timeout 3 s");
    expect(checkSchedule(makeService({ kind: "docker", options: { restartWarnPerHour: 5 } }))).toBe("Jede Minute, warnt bei mehr als 5 Neustarts pro Stunde");
  });
});
