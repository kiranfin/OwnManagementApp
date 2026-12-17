import { ConnectStatus, DiscoveredService, MonitoredService, ServerOverview, ServerView } from "../types";
import {
  agentStateLabel,
  backendStatusLine,
  backendStatusText,
  canAddDirectly,
  checkResultLine,
  countServices,
  discoveredMeta,
  formatSpan,
  groupByServer,
  heroCount,
  heroTone,
  overviewSentence,
  findsSentence,
  reasonText,
  serverFacts,
  serverStateLine,
  serverUsage,
  serviceStatus,
  shouldPollConnect,
  uptimeLabel,
  usageTone
} from "./server";
import { dropPending, dropServer, dropService, putService } from "./serverCache";

const NOW = new Date("2026-12-16T12:00:00Z").getTime();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function service(overrides: Partial<MonitoredService> = {}): MonitoredService {
  return {
    avgLatency24h: null,
    enabled: true,
    expect: "2xx",
    failingSince: null,
    healthUrl: "http://localhost:3000/health",
    id: "s1",
    lastCheck: null,
    lastOkAt: null,
    name: "Backend",
    reason: null,
    recent: [],
    serverId: "a",
    source: "manual",
    status: "online",
    timeoutMs: 5000,
    uptime24h: null,
    uptime7d: null,
    ...overrides
  };
}

function server(overrides: Partial<ServerView> = {}): ServerView {
  return {
    address: null,
    agent: { lastSeenAt: minutesAgo(1), outdated: false, state: "online", version: "1.0.0" },
    color: "blue",
    counts: { offline: 0, online: 0, slow: 0, total: 0 },
    id: "a",
    info: null,
    live: null,
    location: null,
    name: "Server 1",
    provider: null,
    short: "S1",
    traffic: { inBytes: 0, month: null, outBytes: 0 },
    ...overrides
  };
}

function overview(services: MonitoredService[], servers = [server()], lastIncidentAt: string | null = null): ServerOverview {
  return { days: [], lastIncidentAt, pending: [], servers, services, summary: countServices(services), updatedAt: minutesAgo(0) };
}

describe("countServices", () => {
  it("leaves paused backends out and counts an unknown one in the total only", () => {
    const counts = countServices([
      service({ status: "online" }),
      service({ id: "2", status: "slow" }),
      service({ id: "3", status: "offline" }),
      service({ id: "4", status: "unknown" }),
      service({ id: "5", status: "paused" })
    ]);
    expect(counts).toEqual({ offline: 1, online: 1, slow: 1, total: 4 });
  });
});

describe("hero", () => {
  it("counts slow backends as online", () => {
    expect(heroCount({ offline: 0, online: 3, slow: 1, total: 5 })).toBe("4 / 5");
  });

  it("is red with an offline backend, amber with an unknown one and green otherwise", () => {
    expect(heroTone({ offline: 1, online: 2, slow: 0, total: 3 })).toBe("danger");
    expect(heroTone({ offline: 0, online: 2, slow: 0, total: 3 })).toBe("warning");
    expect(heroTone({ offline: 0, online: 2, slow: 1, total: 3 })).toBe("success");
  });
});

describe("overviewSentence", () => {
  it("names an offline backend with its server and the time", () => {
    const text = overviewSentence(overview([service({ failingSince: minutesAgo(14), name: "CoC Tracker", status: "offline" })]), NOW);
    expect(text).toBe("CoC Tracker auf Server 1 ist offline, seit 14 Min.");
  });

  it("explains unknown backends with the gone agent", () => {
    const gone = server({ agent: { lastSeenAt: minutesAgo(180), outdated: false, state: "stale", version: "1.0.0" } });
    const text = overviewSentence(overview([service({ reason: "agent_offline", status: "unknown" })], [gone]), NOW);
    expect(text).toContain("Agent auf Server 1 seit 3 Std. nicht gemeldet");
  });

  it("says all is well with the last incident", () => {
    const text = overviewSentence(overview([service()], [server(), server({ id: "b" })], minutesAgo(60 * 24 * 6)), NOW);
    expect(text).toBe("Alles läuft auf 2 Servern. Der letzte Ausfall war vor 6 Tagen.");
  });
});

describe("formatSpan", () => {
  it("picks minutes, hours and days", () => {
    expect(formatSpan(minutesAgo(0), NOW)).toBe("1 Min.");
    expect(formatSpan(minutesAgo(90), NOW)).toBe("2 Std.");
    expect(formatSpan(minutesAgo(60 * 24), NOW)).toBe("1 Tag");
  });
});

describe("usage", () => {
  it("turns warning from 65 and danger from 85 percent", () => {
    expect(usageTone(64)).toBe("accent");
    expect(usageTone(65)).toBe("warning");
    expect(usageTone(85)).toBe("danger");
    expect(usageTone(null)).toBe("accent");
  });

  it("works out RAM and disk shares and keeps missing values null", () => {
    const live = { at: "", cpu: 12, diskTotal: 100, diskUsed: 25, load: null, memTotal: 200, memUsed: 50, netIn: null, netOut: null };
    expect(serverUsage(live)).toEqual({ cpu: 12, disk: 25, ram: 25 });
    expect(serverUsage(null)).toEqual({ cpu: null, disk: null, ram: null });
  });
});

describe("labels", () => {
  it("shows the agent state", () => {
    expect(agentStateLabel({ lastSeenAt: null, outdated: false, state: "waiting", version: null })).toBe("Wartet auf Agent");
    expect(agentStateLabel({ lastSeenAt: null, outdated: false, state: "stale", version: null })).toBe("Agent weg");
    expect(agentStateLabel({ lastSeenAt: null, outdated: true, state: "online", version: null })).toBe("Agent verbunden, Update möglich");
  });

  it("treats a gone agent as a warning, not as offline", () => {
    const gone = service({ reason: "agent_offline", status: "unknown" });
    expect(serviceStatus(gone)).toEqual({ label: "Agent weg", tone: "warning" });
    expect(reasonText(gone)).toBe("Agent weg");
  });

  it("averages the uptime of the days with checks", () => {
    expect(uptimeLabel([{ day: "1", state: "ok", uptime: 100 }, { day: "2", state: "slow", uptime: 99.5 }, { day: "3", state: "none", uptime: null }])).toBe("99,75 % Uptime");
    expect(uptimeLabel([])).toBe("Noch kein Verlauf");
  });
});

describe("groupByServer", () => {
  it("keeps the servers' order and servers without backends", () => {
    const groups = groupByServer([service({ id: "x", serverId: "b" })], [server(), server({ id: "b" })]);
    expect(groups.map((group) => group.services.length)).toEqual([0, 1]);
  });
});

describe("serverCache", () => {
  it("recounts the server and the summary when a backend changes", () => {
    const next = putService(overview([service()]), service({ status: "offline" }));
    expect(next.servers[0].counts.offline).toBe(1);
    expect(next.summary.online).toBe(0);
  });

  it("removes a backend and the backends of a removed server", () => {
    const base = overview([service(), service({ id: "2", serverId: "b" })], [server(), server({ id: "b" })]);
    expect(dropService(base, "s1").services).toHaveLength(1);
    const without = dropServer(base, "b");
    expect(without.servers).toHaveLength(1);
    expect(without.services.map((entry) => entry.id)).toEqual(["s1"]);
  });
});

describe("connect helpers", () => {
  const expiresAt = new Date(NOW + 30 * 60_000).toISOString();

  const status = (stage: ConnectStatus["stage"]): ConnectStatus => ({ addressMatch: null, expiresAt, failReason: null, servers: [], stage });

  it("polls until the first report, and before that only while the command lives", () => {
    expect(shouldPollConnect(undefined, NOW)).toBe(true);
    expect(shouldPollConnect(status("open"), NOW)).toBe(true);
    expect(shouldPollConnect(status("started"), NOW)).toBe(true);
    expect(shouldPollConnect(status("failed"), NOW)).toBe(true);
    expect(shouldPollConnect(status("reporting"), NOW)).toBe(false);
  });

  it("stops polling an expired command, but keeps waiting for the report of an enrolled agent", () => {
    const late = NOW + 31 * 60_000;

    expect(shouldPollConnect(status("open"), late)).toBe(false);
    expect(shouldPollConnect(status("failed"), late)).toBe(false);
    expect(shouldPollConnect(status("enrolled"), late)).toBe(true);
  });
});

describe("backend sheet helpers", () => {
  it("names the status in one line", () => {
    expect(backendStatusLine(service()).label).toBe("Online");
    expect(backendStatusLine(service({ status: "paused" })).label).toBe("Pausiert");
    const since = new Date(2026, 11, 18, 14, 2).toISOString();
    expect(backendStatusLine(service({ failingSince: since, status: "offline" })).label).toBe("Offline seit 14:02");
  });

  it("explains the status below", () => {
    expect(backendStatusText(service({ enabled: false, status: "paused" }))).toBe("Keine Prüfungen. Der Verlauf bleibt erhalten.");
    expect(backendStatusText(service({ reason: "process_missing", status: "offline" }))).toMatch(/hört kein Prozess mehr/);
    expect(backendStatusText(service({ reason: "agent_offline", status: "unknown" }))).toMatch(/Agent/);
    const lastCheck = { checkedAt: minutesAgo(0), error: null, latencyMs: 41, ok: true, processRunning: true, statusCode: 200 };
    expect(backendStatusText(service({ lastCheck }))).toBe("Antwortet gerade in 41 ms.");
  });

  it("tells the last check under the button", () => {
    expect(checkResultLine(service(), NOW)).toEqual({ ok: null, text: "Noch nie geprüft" });
    const ok = { checkedAt: new Date(NOW - 5000).toISOString(), error: null, latencyMs: 41, ok: true, processRunning: true, statusCode: 200 };
    expect(checkResultLine(service({ lastCheck: ok }), NOW)).toEqual({ ok: true, text: "Gerade geprüft: 200 OK in 41 ms" });
    expect(checkResultLine(service({ lastCheck: { ...ok, error: "keine Antwort nach 5 s", ok: false } }), NOW)).toEqual({ ok: false, text: "Gerade geprüft: keine Antwort nach 5 s" });
    expect(checkResultLine(service({ lastCheck: { ...ok, checkedAt: minutesAgo(5) } }), NOW).text).toBe("Zuletzt geprüft vor 5 min: 200 OK in 41 ms");
  });
});

describe("finds", () => {
  const find = (overrides: Partial<DiscoveredService> = {}): DiscoveredService => ({
    command: "node /home/k/app/dist/main.js",
    directory: null,
    healthPath: "/api/health",
    key: "a:port:3000",
    name: "Grafana",
    nameSource: "health",
    port: 3000,
    statusCode: 200,
    suggestedUrl: "http://127.0.0.1:3000/api/health",
    via: "process",
    ...overrides
  });

  it("describes a find in one short line", () => {
    expect(discoveredMeta(find())).toBe("Port 3000, /api/health antwortet 200");
    expect(discoveredMeta(find({ healthPath: null, port: 3010, statusCode: null }))).toBe("Port 3010, keine Health-Route");
  });

  it("adds right away only with a real name and a health route", () => {
    expect(canAddDirectly(find())).toBe(true);
    expect(canAddDirectly(find({ nameSource: "port" }))).toBe(false);
    expect(canAddDirectly(find({ healthPath: null }))).toBe(false);
  });

  it("counts them in a sentence", () => {
    expect(findsSentence(1, "kiranfin-2")).toBe("1 neuer Dienst auf kiranfin-2");
    expect(findsSentence(2, "kiranfin-2")).toBe("2 neue Dienste auf kiranfin-2");
  });
});

describe("server page helpers", () => {
  it("lists only the facts that are known", () => {
    const facts = serverFacts(server({ address: "198.51.100.24", location: "Wien", provider: "Netcup" }), NOW);

    expect(facts).toEqual([
      { label: "Anbieter", value: "Netcup, Wien" },
      { label: "Adresse", value: "198.51.100.24" }
    ]);
  });

  it("tells how the server is doing", () => {
    expect(serverStateLine(server())).toBe("Online");
    expect(serverStateLine(server({ agent: { lastSeenAt: null, outdated: false, state: "waiting", version: null } }))).toBe("Wartet auf Agent");
    const seen = new Date(2026, 11, 18, 14, 10).toISOString();
    expect(serverStateLine(server({ agent: { lastSeenAt: seen, outdated: false, state: "stale", version: "1.3.0" } }))).toBe("Agent weg seit 14:10");
  });

  it("drops a withdrawn command from the waiting rows", () => {
    const pending = { address: "a", connectId: "c1", expiresAt: minutesAgo(-30), name: "kiranfin", stage: "started" as const };
    const result = dropPending({ ...overview([]), pending: [pending, { ...pending, connectId: "c2" }] }, "c1");

    expect(result.pending.map((entry) => entry.connectId)).toEqual(["c2"]);
  });
});
