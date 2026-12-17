import { StatusTone } from "../components/ui/StatusPill";
import { tagClasses } from "../components/ui/Tag";
import {
  ConnectStatus,
  MonitoredService,
  ServerColor,
  ServerLive,
  ServerOverview,
  ServerView,
  ServiceCounts,
  ServiceReason,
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

/** The app asks for the servers of a command until one connected or the command ran out. */
export function shouldPollConnect(status: ConnectStatus | undefined, now = Date.now()) {
  return !status || (status.servers.length === 0 && new Date(status.expiresAt).getTime() > now);
}

/** "kiranfin", "kiranfin und web-2", "kiranfin, web-2 und db". */
export function joinNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`;
}

/** Port for local URLs ("Port 3001"), otherwise the host name. */
export function serviceTarget(url: string) {
  try {
    const parsed = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(parsed.hostname);
    if (local) return `Port ${parsed.port || (parsed.protocol === "https:" ? "443" : "80")}`;
    return parsed.host;
  } catch {
    return url;
  }
}

const REASON_TEXT: Record<ServiceReason, string> = {
  agent_offline: "Agent weg",
  error: "Fehler",
  http_status: "Falscher Status",
  process_missing: "Prozess läuft nicht",
  refused: "Verbindung abgelehnt",
  timeout: "Keine Antwort",
  unexpected_body: "Unerwartete Antwort"
};

export function reasonText(service: Pick<MonitoredService, "reason" | "lastCheck">) {
  if (!service.reason) return null;
  if (service.reason === "http_status" && service.lastCheck?.statusCode) return `Status ${service.lastCheck.statusCode}`;
  if (service.reason === "error" && service.lastCheck?.error) return service.lastCheck.error;
  return REASON_TEXT[service.reason];
}

export function serviceStatus(service: MonitoredService): { label: string; tone: StatusTone } {
  switch (service.status) {
    case "online":
      return { label: "Online", tone: "success" };
    case "slow":
      // "slow" also covers a single failed check before it counts as offline.
      return service.lastCheck?.ok ? { label: "Langsam", tone: "warning" } : { label: "Gestört", tone: "warning" };
    case "offline":
      return { label: "Offline", tone: "danger" };
    case "paused":
      return { label: "Pausiert", tone: "neutral" };
    case "unknown":
      return service.reason === "agent_offline" ? { label: "Agent weg", tone: "warning" } : { label: "Noch nicht geprüft", tone: "neutral" };
    default:
      return { label: "Noch nicht geprüft", tone: "neutral" };
  }
}

/** Second line of a backend row, e.g. "Port 3000, 38 ms" or "Port 3002, Prozess läuft nicht". */
export function serviceMeta(service: MonitoredService) {
  const target = serviceTarget(service.healthUrl);
  if (!service.enabled) return `${target}, Pausiert`;

  const reason = reasonText(service);
  if (reason) return `${target}, ${reason}`;
  if (service.lastCheck?.latencyMs != null) return `${target}, ${formatMs(service.lastCheck.latencyMs)}`;
  return target;
}

export const SOURCE_LABEL: Record<MonitoredService["source"], string> = {
  discovered: "Erkannt",
  manual: "Manuell"
};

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

/** Paused services are left out, an unknown one (agent gone) counts in the total only. Same rule as the backend. */
export function countServices(services: MonitoredService[]): ServiceCounts {
  const active = services.filter((service) => service.status !== "paused");
  const count = (status: MonitoredService["status"]) => active.filter((service) => service.status === status).length;
  return { offline: count("offline"), online: count("online"), slow: count("slow"), total: active.length };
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
  const where = `Alles läuft auf ${servers.length} ${servers.length === 1 ? "Server" : "Servern"}.`;
  const slowText = slow.length ? ` ${slow.map((service) => service.name).join(" und ")} ${slow.length === 1 ? "ist" : "sind"} gerade langsam.` : "";
  const incident = lastIncidentAt ? ` Der letzte Ausfall war vor ${formatSpan(lastIncidentAt, now)}.` : "";
  return `${where}${slowText}${incident}`;
}

export type HeroTone = "success" | "warning" | "danger";

/** Red when something is offline, amber when something is unknown (an agent is gone), otherwise green. */
export function heroTone(summary: ServiceCounts): HeroTone {
  if (summary.offline > 0) return "danger";
  return summary.online + summary.slow < summary.total ? "warning" : "success";
}

/** Slow backends still answer, so they count as online in the big "5 / 5". */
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
