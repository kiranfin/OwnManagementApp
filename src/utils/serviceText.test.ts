import { makeCheck, makeFind, makeService, makeTestResult } from "../test/serverFixtures";
import {
  backendStatusLine,
  backendStatusText,
  canAddDirectly,
  certDaysLeft,
  checkResultLine,
  discoveredMeta,
  reasonText,
  serviceMeta,
  serviceStatus,
  serviceTarget,
  testHint,
  testResultText,
  warningText
} from "./serviceText";

const NOW = new Date("2026-12-16T12:00:00Z").getTime();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const daysFromNow = (days: number) => new Date(NOW + days * 86_400_000).toISOString();
const daysAgo = (days: number) => daysFromNow(-days);

const minecraft = (details = { players: { online: 2, max: 20 }, version: "Paper 1.8.8" }, overrides = {}) =>
  makeService({ kind: "minecraft", lastCheck: makeCheck({ checkedAt: minutesAgo(0), latencyMs: 12 }, details), target: "localhost:25565", ...overrides });

const unit = (overrides = {}) =>
  makeService({
    kind: "systemd",
    lastCheck: makeCheck({ checkedAt: minutesAgo(0), latencyMs: 3 }, { activeSince: daysAgo(3), activeState: "active", memoryBytes: 84 * 1024 * 1024, subState: "running" }),
    options: { restartWarnPerHour: 3 },
    target: "nginx.service",
    ...overrides
  });

describe("serviceTarget", () => {
  it("shows the port of a local address and the host otherwise", () => {
    expect(serviceTarget(makeService({ target: "http://localhost:3001/health" }))).toBe("Port 3001");
    expect(serviceTarget(makeService({ target: "https://127.0.0.1/health" }))).toBe("Port 443");
    expect(serviceTarget(makeService({ target: "https://kiranfin.de/health" }))).toBe("kiranfin.de");
    expect(serviceTarget(makeService({ kind: "minecraft", target: "localhost:25565" }))).toBe("Port 25565");
    expect(serviceTarget(makeService({ kind: "tcp", target: "db.example.com:5432" }))).toBe("db.example.com:5432");
  });

  it("names the tool of a unit or a container", () => {
    expect(serviceTarget(unit())).toBe("systemd");
    expect(serviceTarget(makeService({ kind: "docker", target: "web" }))).toBe("Docker");
  });
});

describe("status", () => {
  it("treats a gone agent as a warning, not as offline", () => {
    const gone = makeService({ reason: "agent_offline", status: "unknown" });
    expect(serviceStatus(gone)).toEqual({ label: "Agent weg", tone: "warning" });
    expect(reasonText(gone)).toBe("Agent weg");
  });

  it("names the warning and keeps it amber", () => {
    expect(serviceStatus(makeService({ status: "warning", warning: "cert_expiring" }))).toEqual({ label: "Zertifikat läuft ab", tone: "warning" });
    expect(serviceStatus(minecraft(undefined, { status: "warning", warning: "full" }))).toEqual({ label: "Voll", tone: "warning" });
    expect(serviceStatus(unit({ status: "warning", warning: "restarting" }))).toEqual({ label: "Startet ständig neu", tone: "warning" });
  });

  it("says a unit runs and an old agent cannot check yet", () => {
    expect(serviceStatus(unit()).label).toBe("Läuft");
    expect(serviceStatus(makeService({ reason: "agent_outdated", status: "unknown" }))).toEqual({ label: "Agent zu alt", tone: "warning" });
  });

  it("words the reasons of the new kinds", () => {
    expect(reasonText(makeService({ reason: "not_minecraft" }))).toBe("Kein Minecraft");
    expect(reasonText(makeService({ reason: "container_stopped" }))).toBe("Container gestoppt");
    expect(reasonText(makeService({ reason: "unit_failed" }))).toBe("Unit fehlgeschlagen");
  });
});

describe("serviceMeta", () => {
  it("tells port and answer time of a website", () => {
    expect(serviceMeta(makeService({ lastCheck: makeCheck() }))).toBe("Port 3000, 41 ms");
    expect(serviceMeta(makeService({ enabled: false }))).toBe("Port 3000, Pausiert");
    expect(serviceMeta(makeService({ reason: "process_missing", status: "offline" }))).toBe("Port 3000, Prozess läuft nicht");
  });

  it("tells the players of a Minecraft server", () => {
    expect(serviceMeta(minecraft(), NOW)).toBe("Port 25565, 2 von 20 Spielern, 12 ms");
  });

  it("tells since when a unit runs, without an answer time", () => {
    expect(serviceMeta(unit(), NOW)).toBe("systemd, läuft seit 3 Tagen");
  });

  it("shows the days of an ending certificate and the restarts", () => {
    const cert = makeService({
      lastCheck: makeCheck({ latencyMs: 80 }, { certExpiresAt: daysFromNow(6) }),
      status: "warning",
      target: "https://kiranfin.de",
      warning: "cert_expiring"
    });
    expect(serviceMeta(cert, NOW)).toBe("kiranfin.de, Zertifikat noch 6 Tage, 80 ms");
    expect(serviceMeta(unit({ status: "warning", warning: "restarting" }), NOW)).toBe("systemd, Startet ständig neu");
  });
});

describe("backend sheet texts", () => {
  it("names the status in one line", () => {
    expect(backendStatusLine(makeService()).label).toBe("Online");
    expect(backendStatusLine(makeService({ status: "paused" })).label).toBe("Pausiert");
    const since = new Date(2026, 11, 18, 14, 2).toISOString();
    expect(backendStatusLine(makeService({ failingSince: since, status: "offline" })).label).toBe("Offline seit 14:02");
  });

  it("explains the status below", () => {
    expect(backendStatusText(makeService({ enabled: false, status: "paused" }))).toBe("Keine Prüfungen. Der Verlauf bleibt erhalten.");
    expect(backendStatusText(makeService({ reason: "process_missing", status: "offline" }))).toMatch(/hört kein Prozess mehr/);
    expect(backendStatusText(makeService({ reason: "agent_offline", status: "unknown" }))).toMatch(/Agent/);
    expect(backendStatusText(makeService({ lastCheck: makeCheck() }))).toBe("Antwortet gerade in 41 ms.");
  });

  it("explains an agent that is too old", () => {
    expect(backendStatusText(makeService({ reason: "agent_outdated", status: "unknown" }))).toMatch(/kennt diesen Typ noch nicht/);
  });

  it("tells how a Minecraft server does and when it is full", () => {
    expect(backendStatusText(minecraft(), NOW)).toBe("2 von 20 Spielern, Paper 1.8.8, gerade 12 ms.");
    const full = minecraft({ players: { online: 20, max: 20 }, version: "Paper 1.8.8" }, { status: "warning", warning: "full" });
    expect(backendStatusText(full, NOW)).toBe("20 von 20 Spielern. Neue Spieler kommen gerade nicht mehr rein.");
  });

  it("tells that a port or an address does not take connections", () => {
    const down = makeService({ kind: "tcp", lastOkAt: null, reason: "refused", status: "offline", target: "localhost:5432" });
    expect(backendStatusText(down)).toBe("Port 5432 nimmt keine Verbindung an.");
    expect(backendStatusText(makeService({ kind: "minecraft", reason: "not_minecraft", status: "offline", target: "localhost:80" }))).toBe("Unter dieser Adresse antwortet kein Minecraft-Server.");
  });

  it("tells since when a unit is active and its memory", () => {
    expect(backendStatusText(unit(), NOW)).toBe("Aktiv seit 3 Tagen, nutzt gerade 84 MB RAM.");
  });

  it("explains a unit that restarts all the time", () => {
    const loop = unit({ status: "warning", warning: "restarting" });
    expect(warningText(loop, NOW)).toBe("Mehr als 3 Neustarts in der letzten Stunde. systemd fängt es jedes Mal wieder auf.");
    expect(warningText(makeService({ kind: "docker", options: { restartWarnPerHour: 5 }, warning: "restarting" }), NOW)).toMatch(/Mehr als 5 Neustarts.*Docker/);
  });

  it("counts the days a certificate has left", () => {
    expect(certDaysLeft({ certExpiresAt: daysFromNow(6) }, NOW)).toBe(6);
    expect(certDaysLeft({ certExpiresAt: daysAgo(2) }, NOW)).toBe(0);
    expect(certDaysLeft(null, NOW)).toBeNull();
    const text = warningText(makeService({ lastCheck: makeCheck({}, { certExpiresAt: daysFromNow(6) }), warning: "cert_expiring" }), NOW);
    expect(text).toMatch(/nur noch 6 Tage/);
  });
});

describe("checkResultLine", () => {
  it("tells the last check under the button", () => {
    expect(checkResultLine(makeService(), NOW)).toEqual({ ok: null, text: "Noch nie geprüft" });
    const ok = makeCheck({ checkedAt: new Date(NOW - 5000).toISOString() });
    expect(checkResultLine(makeService({ lastCheck: ok }), NOW)).toEqual({ ok: true, text: "Gerade geprüft: 200 OK in 41 ms" });
    expect(checkResultLine(makeService({ lastCheck: { ...ok, error: "keine Antwort nach 5 s", ok: false } }), NOW)).toEqual({ ok: false, text: "Gerade geprüft: keine Antwort nach 5 s" });
    expect(checkResultLine(makeService({ lastCheck: { ...ok, checkedAt: minutesAgo(5) } }), NOW).text).toBe("Zuletzt geprüft vor 5 min: 200 OK in 41 ms");
  });

  it("words the result of the other kinds", () => {
    expect(checkResultLine(minecraft(), NOW).text).toBe("Gerade geprüft: 2 Spieler, 12 ms");
    expect(checkResultLine(makeService({ kind: "tcp", lastCheck: makeCheck({ checkedAt: minutesAgo(0), latencyMs: 2 }) }), NOW).text).toBe("Gerade geprüft: Verbindung in 2 ms");
    expect(checkResultLine(unit(), NOW).text).toBe("Gerade geprüft: active (running)");
  });
});

describe("finds", () => {
  it("describes a find in one short line", () => {
    expect(discoveredMeta(makeFind())).toBe("Port 3000, /api/health antwortet 200");
    expect(discoveredMeta(makeFind({ healthPath: null, port: 3010, statusCode: null }))).toBe("Port 3010, keine Health-Route");
    const mc = makeFind({ details: { players: { online: 2, max: 20 }, version: "Paper 1.8.8" }, kind: "minecraft", port: 25565 });
    expect(discoveredMeta(mc)).toBe("Port 25565, Minecraft Paper 1.8.8, 2 von 20 Spielern");
    expect(discoveredMeta(makeFind({ kind: "tcp", port: 5432 }))).toBe("Port 5432, nimmt Verbindungen an");
    expect(discoveredMeta(makeFind({ kind: "docker", port: null }))).toBe("Container, ohne Port");
  });

  it("adds right away what has nothing left to decide", () => {
    expect(canAddDirectly(makeFind())).toBe(true);
    expect(canAddDirectly(makeFind({ nameSource: "port" }))).toBe(false);
    expect(canAddDirectly(makeFind({ healthPath: null }))).toBe(false);
    expect(canAddDirectly(makeFind({ kind: "minecraft", nameSource: "port" }))).toBe(true);
    expect(canAddDirectly(makeFind({ kind: "tcp" }))).toBe(true);
    expect(canAddDirectly(makeFind({ kind: "docker", port: null }))).toBe(false);
  });
});

describe("test of the form", () => {
  it("words what the test found per kind", () => {
    expect(testResultText("http", makeTestResult({ latencyMs: 38 }))).toBe("Antwortet: 200 OK in 38 ms");
    expect(testResultText("minecraft", makeTestResult({ details: { players: { online: 2, max: 20 }, version: "Paper 1.8.8" }, latencyMs: 12 }))).toBe("Antwortet, 2 von 20 Spielern, Paper 1.8.8, 12 ms");
    expect(testResultText("tcp", makeTestResult({ latencyMs: 2 }))).toBe("Verbindung klappt, 2 ms");
    expect(testResultText("systemd", makeTestResult({ details: { activeState: "active", subState: "running" } }))).toBe("Unit: active (running)");
    expect(testResultText("docker", makeTestResult({ details: null }))).toBe("Container: läuft");
    expect(testResultText("tcp", makeTestResult({ error: "Verbindung abgelehnt", ok: false }))).toBe("Verbindung abgelehnt");
  });

  it("tells what the agent does before there is a result", () => {
    expect(testHint("http", "oracle")).toMatch(/prüft die URL/);
    expect(testHint("minecraft", "oracle")).toMatch(/verbindet sich/);
    expect(testHint("systemd", "oracle")).toMatch(/systemd/);
    expect(testHint("docker", "oracle")).toMatch(/Container/);
  });
});
