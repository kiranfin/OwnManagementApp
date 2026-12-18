import { tagClasses } from "../components/ui/Tag";
import {
  ConnectStatus,
  MonitoredService,
  ServerColor,
  ServerLive,
  ServerOverview,
  ServerView,
  ServiceCounts,
  UptimeDay
} from "../types";

const de = (value: number, digits: number) => value.toFixed(digits).replace(".", ",");

/** 1536 -> "1,5 KB". Uses 1024 steps like `free` and `df`. */
export function formatBytes(bytes: number, digits = 1) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }

  return `${de(value, unit === 0 || value >= 100 ? 0 : digits)} ${units[unit]}`;
}

export function formatPercent(value: number, digits = 0) {
  return `${de(value, digits)} %`;
}

export function formatMs(ms: number) {
  return ms >= 1000 ? `${de(ms / 1000, 1)} s` : `${Math.round(ms)} ms`;
}

/** Bandwidth in bytes per second as Mbit/s (network) or MB/s (disk). */
export function formatRate(bytesPerSecond: number, kind: "network" | "disk") {
  if (kind === "network") {
    const mbit = (bytesPerSecond * 8) / 1_000_000;
    return `${de(mbit, mbit >= 10 ? 0 : 1)} Mbit/s`;
  }

  const mb = bytesPerSecond / (1024 * 1024);
  return `${de(mb, mb >= 10 ? 0 : 1)} MB/s`;
}

export function formatUptime(seconds: number) {
  const days = Math.floor(seconds / 86400);
  if (days >= 2) return `${days} Tagen`;
  if (days === 1) return "1 Tag";
  const hours = Math.floor(seconds / 3600);
  if (hours >= 1) return `${hours} h`;
  return `${Math.max(1, Math.floor(seconds / 60))} min`;
}

/** "vor 20 s", "vor 5 min", "vor 2 h". */
export function formatAgo(iso: string, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `vor ${seconds} s`;
  if (seconds < 3600) return `vor ${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `vor ${Math.round(seconds / 3600)} h`;
  return `vor ${Math.round(seconds / 86400)} T`;
}

export function formatClock(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return date.toDateString() === today.toDateString() ? `Heute ${time}` : `${date.getDate()}.${date.getMonth() + 1}. ${time}`;
}

/** "14:20", the clock time of a moment today (a connect command lives an hour). */
export function formatTimeOfDay(iso: string) {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Without the live socket the app asks for a command's stage until the server reports or the command ran out. */
export function shouldPollConnect(status: ConnectStatus | undefined, now = Date.now()) {
  if (!status) return true;
  if (status.stage === "reporting") return false;
  // Once the agent has its token only its first report is missing, however old the command is.
  if (status.stage === "enrolled") return true;
  return new Date(status.expiresAt).getTime() > now;
}

/** Tag tile colors of a server (the server colors are a subset of the tag tones). */
export function serverTagClasses(color: ServerColor) {
  return tagClasses[color];
}

export type UsageTone = "accent" | "warning" | "danger";

/** Color of a ring or bar: accent, warning from 65 percent and danger from 85 percent. */
export function usageTone(percent: number | null): UsageTone {
  if (percent != null && percent >= 85) return "danger";
  if (percent != null && percent >= 65) return "warning";
  return "accent";
}

function share(part: number | null, total: number | null) {
  return part != null && total ? Math.min(100, (part / total) * 100) : null;
}

/** CPU, RAM and disk of the live values in percent, null where the agent reports nothing. */
export function serverUsage(live: ServerLive | null) {
  return {
    cpu: live?.cpu ?? null,
    disk: share(live?.diskUsed ?? null, live?.diskTotal ?? null),
    ram: share(live?.memUsed ?? null, live?.memTotal ?? null)
  };
}

/** Paused services are left out, an unknown one (agent gone) counts in the total only, a warning counts as slow. Same rule as the backend. */
export function countServices(services: MonitoredService[]): ServiceCounts {
  const active = services.filter((service) => service.status !== "paused");
  const count = (...statuses: MonitoredService["status"][]) => active.filter((service) => statuses.includes(service.status)).length;
  return { offline: count("offline"), online: count("online"), slow: count("slow", "warning"), total: active.length };
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** "14 Min.", "3 Std.", "6 Tagen": how long something lasts or lasted, for "seit ..." and "vor ...". */
export function formatSpan(iso: string, now = Date.now()) {
  const ms = Math.max(0, now - new Date(iso).getTime());
  if (ms < HOUR_MS) return `${Math.max(1, Math.round(ms / MINUTE_MS))} Min.`;
  if (ms < DAY_MS) return `${Math.round(ms / HOUR_MS)} Std.`;
  const days = Math.round(ms / DAY_MS);
  return days === 1 ? "1 Tag" : `${days} Tagen`;
}

/** The sentence under the big count: what is wrong, or that all is well and when it last was not. */
export function overviewSentence(overview: ServerOverview, now = Date.now()) {
  const { lastIncidentAt, servers, services } = overview;
  const active = services.filter((service) => service.status !== "paused");
  const serverName = (id: string) => servers.find((server) => server.id === id)?.name ?? "Server";

  const offline = active.filter((service) => service.status === "offline");
  if (offline.length === 1) {
    const [service] = offline;
    const since = service.failingSince ? `, seit ${formatSpan(service.failingSince, now)}` : "";
    const detail = service.reason === "process_missing" ? " Der Prozess läuft nicht mehr." : "";
    return `${service.name} auf ${serverName(service.serverId)} ist offline${since}${since.endsWith(".") ? "" : "."}${detail}`;
  }
  if (offline.length > 1) return `${offline.length} Backends sind offline, zuerst ${offline[0].name} auf ${serverName(offline[0].serverId)}.`;

  const unknown = active.filter((service) => service.status === "unknown" && service.reason === "agent_offline");
  if (unknown.length) {
    const server = servers.find((entry) => entry.id === unknown[0].serverId);
    const gone = server?.agent.lastSeenAt ? `seit ${formatSpan(server.agent.lastSeenAt, now)} ` : "";
    return `${unknown.length === 1 ? "1 Backend ist" : `${unknown.length} Backends sind`} unbekannt, weil sich der Agent auf ${server?.name ?? "einem Server"} ${gone}nicht gemeldet hat.`;
  }

  const slow = active.filter((service) => service.status === "slow");
  const warned = active.filter((service) => service.status === "warning");
  const where = `Alles läuft auf ${servers.length} ${servers.length === 1 ? "Server" : "Servern"}.`;
  const slowText = slow.length ? ` ${slow.map((service) => service.name).join(" und ")} ${slow.length === 1 ? "ist" : "sind"} gerade langsam.` : "";
  const warnText = warned.length ? ` ${warned.map((service) => service.name).join(" und ")} ${warned.length === 1 ? "braucht" : "brauchen"} einen Blick.` : "";
  const incident = lastIncidentAt ? ` Der letzte Ausfall war vor ${formatSpan(lastIncidentAt, now)}.` : "";
  return `${where}${slowText}${warnText}${incident}`;
}

export type HeroTone = "success" | "warning" | "danger";

/** Red when something is offline, amber when something is unknown (an agent is gone), otherwise green. */
export function heroTone(summary: ServiceCounts): HeroTone {
  if (summary.offline > 0) return "danger";
  return summary.online + summary.slow < summary.total ? "warning" : "success";
}

/** Slow backends and those with a warning still answer, so they count as online in the big "5 / 5". */
export function heroCount(summary: ServiceCounts) {
  return `${summary.online + summary.slow} / ${summary.total}`;
}

/** Mean uptime of the days that have checks, "99,96 % Uptime", or a note while there is no history yet. */
export function uptimeLabel(days: UptimeDay[]) {
  const values = days.map((day) => day.uptime).filter((uptime): uptime is number => uptime !== null);
  if (!values.length) return "Noch kein Verlauf";
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return `${mean.toFixed(2).replace(".", ",")} % Uptime`;
}

/** One entry per server in the servers' order, also for servers without backends. */
export function groupByServer(services: MonitoredService[], servers: ServerView[]) {
  return servers.map((server) => ({ server, services: services.filter((service) => service.serverId === server.id) }));
}

/** "Hetzner, Nürnberg, 3 Backends": provider and place are free text and may be missing. */
export function serverSubtitle(server: ServerView) {
  const count = server.counts.total;
  return [server.provider, server.location, `${count} ${count === 1 ? "Backend" : "Backends"}`].filter(Boolean).join(", ");
}

export function agentStateLabel(agent: ServerView["agent"]) {
  if (agent.state === "waiting") return "Wartet auf Agent";
  if (agent.state === "stale") return "Agent weg";
  return agent.outdated ? "Agent verbunden, Update möglich" : "Agent verbunden";
}

/** "182 GB raus", the outgoing traffic of the month, which is what the providers count. */
export function formatTraffic(traffic: ServerView["traffic"]) {
  return traffic.month ? `${formatBytes(traffic.outBytes, 0)} raus, ${formatBytes(traffic.inBytes, 0)} rein` : "Noch keine Daten";
}

function hardware(server: ServerView) {
  const { info } = server;
  if (!info) return null;
  const parts = [
    info.cpuCount ? `${info.cpuCount} vCPU` : null,
    info.memTotal ? `${formatBytes(info.memTotal, 1)} RAM` : null,
    info.diskTotal ? formatBytes(info.diskTotal, 0) : null
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Rows of "Über den Server". Missing facts are left out, a server without data shows only what the owner typed in. */
export function serverFacts(server: ServerView, now = Date.now()) {
  const place = [server.provider, server.location].filter(Boolean).join(", ");
  const bootedAt = server.info?.bootedAt;
  const facts: { label: string; value: string | null }[] = [
    { label: "Anbieter", value: place || null },
    { label: "Adresse", value: server.address },
    { label: "Hardware", value: hardware(server) },
    { label: "System", value: server.info?.os ?? null },
    { label: "Läuft seit", value: bootedAt ? formatUptime((now - new Date(bootedAt).getTime()) / 1000) : null },
    { label: "Traffic im Monat", value: server.traffic.month ? formatTraffic(server.traffic) : null }
  ];
  return facts.filter((fact): fact is { label: string; value: string } => fact.value !== null);
}

/** The state line under the server name: "Online", "Agent weg seit 14:10" or "Wartet auf Agent". */
export function serverStateLine(server: ServerView) {
  if (server.agent.state === "waiting") return "Wartet auf Agent";
  if (server.agent.state === "stale") return `Agent weg${server.agent.lastSeenAt ? ` seit ${formatTimeOfDay(server.agent.lastSeenAt)}` : ""}`;
  return "Online";
}

/** "2 neue Dienste auf kiranfin-2", the line of the finds row on the overview. */
export function findsSentence(count: number, serverName: string) {
  return `${count} ${count === 1 ? "neuer Dienst" : "neue Dienste"} auf ${serverName}`;
}
