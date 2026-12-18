import { StatusTone } from "../components/ui/StatusPill";
import { CheckDetails, CheckKind, DiscoveredService, HealthCheckResult, MonitoredService, ServiceReason, ServiceWarning } from "../types";
import { isServiceKind } from "./checkKinds";
import { formatAgo, formatBytes, formatClock, formatMs, formatSpan, formatTimeOfDay } from "./server";

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "::1", "0.0.0.0"];

function placeOf(host: string, port: string, secure = false) {
  if (LOCAL_HOSTS.includes(host)) return `Port ${port || (secure ? "443" : "80")}`;
  return port ? `${host}:${port}` : host;
}

/** What a backend points at in one short piece: "Port 3001", "kiranfin.de", "systemd" or "Docker". */
export function serviceTarget(service: Pick<MonitoredService, "kind" | "target">) {
  if (service.kind === "systemd") return "systemd";
  if (service.kind === "docker") return "Docker";

  if (service.kind === "http") {
    try {
      const parsed = new URL(service.target);
      return LOCAL_HOSTS.includes(parsed.hostname) ? placeOf(parsed.hostname, parsed.port, parsed.protocol === "https:") : parsed.host;
    } catch {
      return service.target;
    }
  }

  const split = service.target.lastIndexOf(":");
  return split > 0 ? placeOf(service.target.slice(0, split), service.target.slice(split + 1)) : service.target;
}

const REASON_TEXT: Record<ServiceReason, string> = {
  agent_offline: "Agent weg",
  agent_outdated: "Agent zu alt",
  container_missing: "Container fehlt",
  container_stopped: "Container gestoppt",
  docker_unreadable: "Docker nicht lesbar",
  error: "Fehler",
  http_status: "Falscher Status",
  not_minecraft: "Kein Minecraft",
  process_missing: "Prozess läuft nicht",
  refused: "Verbindung abgelehnt",
  timeout: "Keine Antwort",
  unexpected_body: "Unerwartete Antwort",
  unit_failed: "Unit fehlgeschlagen",
  unit_missing: "Unit fehlt"
};

/** The short reason of a failed or unknown backend, "Status 503" or "Container gestoppt". */
export function reasonText(service: Pick<MonitoredService, "reason" | "lastCheck">) {
  if (!service.reason) return null;
  if (service.reason === "http_status" && service.lastCheck?.statusCode) return `Status ${service.lastCheck.statusCode}`;
  if (service.reason === "error" && service.lastCheck?.error) return service.lastCheck.error;
  return REASON_TEXT[service.reason];
}

const WARNING_LABEL: Record<ServiceWarning, string> = {
  cert_expiring: "Zertifikat läuft ab",
  full: "Voll",
  restarting: "Startet ständig neu"
};

/** Whole days until the certificate ends, never below 0. Null without a certificate. */
export function certDaysLeft(details: CheckDetails | null | undefined, now = Date.now()) {
  if (!details?.certExpiresAt) return null;
  return Math.max(0, Math.ceil((new Date(details.certExpiresAt).getTime() - now) / DAY_MS));
}

const daysText = (days: number) => (days === 1 ? "1 Tag" : `${days} Tage`);

/** Status word and tone of a backend. */
export function serviceStatus(service: MonitoredService): { label: string; tone: StatusTone } {
  switch (service.status) {
    case "online":
      return { label: isServiceKind(service.kind) ? "Läuft" : "Online", tone: "success" };
    case "slow":
      // "slow" also covers a single failed check before it counts as offline.
      return service.lastCheck?.ok ? { label: "Langsam", tone: "warning" } : { label: "Gestört", tone: "warning" };
    case "warning":
      return { label: service.warning ? WARNING_LABEL[service.warning] : "Achtung", tone: "warning" };
    case "offline":
      return { label: "Offline", tone: "danger" };
    case "paused":
      return { label: "Pausiert", tone: "neutral" };
    case "unknown":
      if (service.reason === "agent_outdated") return { label: "Agent zu alt", tone: "warning" };
      return service.reason === "agent_offline" ? { label: "Agent weg", tone: "warning" } : { label: "Noch nicht geprüft", tone: "neutral" };
    default:
      return { label: "Noch nicht geprüft", tone: "neutral" };
  }
}

function playersText(details: CheckDetails | null | undefined) {
  return details?.players ? `${details.players.online} von ${details.players.max} Spielern` : null;
}

function sinceText(details: CheckDetails | null | undefined, now: number) {
  return details?.activeSince ? `läuft seit ${formatSpan(details.activeSince, now)}` : null;
}

/** The part of a row's meta line that belongs to the kind: players, certificate, uptime of the unit. */
function kindFacts(service: MonitoredService, now: number) {
  const details = service.lastCheck?.details;
  if (service.warning === "cert_expiring") return [`Zertifikat noch ${daysText(certDaysLeft(details, now) ?? 0)}`];
  if (service.warning === "restarting") return ["Startet ständig neu"];
  if (service.kind === "minecraft") return [playersText(details)];
  if (isServiceKind(service.kind)) return [sinceText(details, now) ?? details?.activeState ?? null];
  return [];
}

/** Second line of a backend row, e.g. "Port 3000, 38 ms", "Port 25565, 2 von 20 Spielern, 12 ms" or "systemd, läuft seit 3 Tagen". */
export function serviceMeta(service: MonitoredService, now = Date.now()) {
  const target = serviceTarget(service);
  if (!service.enabled) return `${target}, Pausiert`;

  const reason = reasonText(service);
  if (reason) return `${target}, ${reason}`;

  const latency = service.lastCheck?.latencyMs;
  const showLatency = latency != null && !isServiceKind(service.kind);
  const parts = [target, ...kindFacts(service, now), showLatency ? formatMs(latency) : null];
  return parts.filter(Boolean).join(", ");
}

/** The sentence under a warning: what is going on and why it matters. */
export function warningText(service: MonitoredService, now = Date.now()) {
  const details = service.lastCheck?.details;
  if (service.warning === "cert_expiring") {
    const days = certDaysLeft(details, now) ?? 0;
    return `Die Seite antwortet, aber das Zertifikat gilt nur noch ${daysText(days)}. Danach warnen Browser vor ihr.`;
  }
  if (service.warning === "full") {
    return `${playersText(details) ?? "Alle Plätze belegt"}. Neue Spieler kommen gerade nicht mehr rein.`;
  }
  if (service.warning === "restarting") {
    const runner = service.kind === "docker" ? "Docker" : "systemd";
    return `Mehr als ${service.options.restartWarnPerHour ?? 3} Neustarts in der letzten Stunde. ${runner} fängt es jedes Mal wieder auf.`;
  }
  return null;
}

const OFFLINE_TEXT: Partial<Record<ServiceReason, string>> = {
  container_missing: "Den Container gibt es auf dem Server nicht.",
  container_stopped: "Der Container ist gestoppt.",
  docker_unreadable: "Docker lässt sich auf dem Server nicht lesen.",
  not_minecraft: "Unter dieser Adresse antwortet kein Minecraft-Server.",
  process_missing: "Auf diesem Port hört kein Prozess mehr.",
  unit_failed: "Die Unit ist fehlgeschlagen.",
  unit_missing: "Diese Unit gibt es auf dem Server nicht."
};

function offlineText(service: MonitoredService) {
  const lastOk = service.lastOkAt ? ` Zuletzt online: ${formatClock(service.lastOkAt)}.` : "";
  const known = service.reason ? OFFLINE_TEXT[service.reason] : undefined;
  if (known) return `${known}${lastOk}`;

  const reason = reasonText(service);
  if (service.kind === "minecraft" || service.kind === "tcp") {
    return `${serviceTarget(service)} nimmt keine Verbindung an.${lastOk}`;
  }
  return reason ? `${reason}.${lastOk}` : null;
}

function onlineText(service: MonitoredService, now: number) {
  const details = service.lastCheck?.details;
  const latency = service.lastCheck?.latencyMs;
  const ms = latency != null ? formatMs(latency) : null;

  if (service.kind === "minecraft" && details?.players) {
    return `${playersText(details)}${details.version ? `, ${details.version}` : ""}${ms ? `, gerade ${ms}` : ""}.`;
  }
  if (isServiceKind(service.kind) && details?.activeSince) {
    const memory = details.memoryBytes != null ? `, nutzt gerade ${formatBytes(details.memoryBytes, 0)} RAM` : "";
    return `Aktiv seit ${formatSpan(details.activeSince, now)}${memory}.`;
  }
  if (service.kind === "tcp" && ms) return `Nimmt Verbindungen an, ${ms}.`;
  return ms ? `Antwortet gerade in ${ms}.` : null;
}

/** The big line of the backend sheet: "Online", "Offline seit 14:02", "Pausiert". */
export function backendStatusLine(service: MonitoredService): { label: string; tone: StatusTone } {
  const status = serviceStatus(service);
  if (service.status === "offline" && service.failingSince) return { label: `Offline seit ${formatTimeOfDay(service.failingSince)}`, tone: status.tone };
  return status;
}

/** The sentence under the status line: why it is down, or how it is doing. */
export function backendStatusText(service: MonitoredService, now = Date.now()) {
  if (!service.enabled || service.status === "paused") return "Keine Prüfungen. Der Verlauf bleibt erhalten.";
  if (service.reason === "agent_offline") return "Der Agent auf dem Server meldet sich nicht, darum ist der Stand unbekannt.";
  if (service.reason === "agent_outdated") return "Der Agent auf dem Server kennt diesen Typ noch nicht. Mit der neuen Version wird geprüft.";

  if (service.status === "warning") return warningText(service, now) ?? "Der Dienst läuft, braucht aber einen Blick.";
  if (service.status === "offline" || service.status === "slow") {
    const text = service.status === "offline" ? offlineText(service) : null;
    if (text) return text;
  }
  return onlineText(service, now) ?? "Noch nicht geprüft.";
}

function resultSuccess(service: MonitoredService) {
  const check = service.lastCheck;
  const details = check?.details;
  const ms = check?.latencyMs != null ? formatMs(check.latencyMs) : null;
  if (service.kind === "minecraft" && details?.players) return `${details.players.online} Spieler${ms ? `, ${ms}` : ""}`;
  if (service.kind === "tcp") return `Verbindung${ms ? ` in ${ms}` : ""}`;
  if (isServiceKind(service.kind)) return `${details?.activeState ?? "active"}${details?.subState ? ` (${details.subState})` : ""}`;
  return `${check?.statusCode ?? 200} OK${ms ? ` in ${ms}` : ""}`;
}

/** Result line under "Jetzt prüfen": the last check, "Gerade geprüft: 200 OK in 41 ms". */
export function checkResultLine(service: MonitoredService, now = Date.now()) {
  const check = service.lastCheck;
  if (!check) return { ok: null, text: "Noch nie geprüft" };

  const fresh = now - new Date(check.checkedAt).getTime() < 60 * 1000;
  const prefix = fresh ? "Gerade geprüft" : `Zuletzt geprüft ${formatAgo(check.checkedAt, now)}`;
  if (!check.ok) return { ok: false, text: `${prefix}: ${check.error ?? "keine Antwort"}` };
  return { ok: true, text: `${prefix}: ${resultSuccess(service)}` };
}

/** "Port 3000, /api/health antwortet 200": what the agent found, short. The full command stays in the form. */
export function discoveredMeta(item: DiscoveredService) {
  const port = item.port != null ? `Port ${item.port}` : null;
  if (item.kind === "minecraft") {
    const version = item.details?.version ? ` ${item.details.version}` : "";
    return [port, `Minecraft${version}`, playersText(item.details)].filter(Boolean).join(", ");
  }
  if (item.kind === "tcp") return `${port}, nimmt Verbindungen an`;
  if (item.kind === "docker" || item.kind === "systemd") return [item.kind === "docker" ? "Container" : "Unit", port ?? "ohne Port"].join(", ");

  const health = item.healthPath ? `${item.healthPath} antwortet ${item.statusCode ?? 200}` : "keine Health-Route";
  return `${port}, ${health}`;
}

/**
 * A find can be added without asking when nothing is left to decide: Minecraft and port finds have their address,
 * a website needs a real name and a health route, a container needs the form (it may offer more than one way to check).
 */
export function canAddDirectly(item: DiscoveredService) {
  if (item.kind === "minecraft" || item.kind === "tcp") return item.port != null;
  if (item.kind === "http") return item.nameSource !== "port" && Boolean(item.healthPath);
  return false;
}

/** What the automatic test of the form found: "Antwortet: 200 OK in 41 ms", "2 von 20 Spielern, Paper 1.8.8, 12 ms". */
export function testResultText(kind: CheckKind, result: HealthCheckResult) {
  if (!result.ok) return result.error ?? "Keine Antwort";

  const ms = result.latencyMs != null ? formatMs(result.latencyMs) : null;
  const details = result.details;
  if (kind === "minecraft") return ["Antwortet", playersText(details), details?.version, ms].filter(Boolean).join(", ");
  if (kind === "tcp") return `Verbindung klappt${ms ? `, ${ms}` : ""}`;
  if (isServiceKind(kind)) {
    const state = details?.activeState ? `${details.activeState}${details.subState ? ` (${details.subState})` : ""}` : "läuft";
    return `${kind === "docker" ? "Container" : "Unit"}: ${state}`;
  }
  return `Antwortet: ${result.statusCode} OK${ms ? ` in ${ms}` : ""}`;
}

/** The line under the target field before there is a result: what the agent will do with it. */
export function testHint(kind: CheckKind, serverName: string) {
  if (kind === "minecraft" || kind === "tcp") return `Der Agent auf ${serverName} verbindet sich selbst, localhost geht also.`;
  if (kind === "systemd") return `Der Agent auf ${serverName} fragt systemd nach dem Stand der Unit.`;
  if (kind === "docker") return `Der Agent auf ${serverName} liest den Stand des Containers.`;
  return `Der Agent auf ${serverName} prüft die URL, localhost geht also.`;
}
