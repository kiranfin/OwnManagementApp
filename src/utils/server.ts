import { StatusTone } from "../components/ui/StatusPill";
import { MonitoredService, ServiceReason } from "../types";

const de = (value: number, digits: number) => value.toFixed(digits).replace(".", ",");

/** 1536 -> "1,5 KB". Uses 1024 steps like the Hetzner console and `free`. */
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

export const HETZNER_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  deleting: { label: "Wird gelöscht", tone: "danger" },
  initializing: { label: "Startet", tone: "warning" },
  migrating: { label: "Migriert", tone: "warning" },
  off: { label: "Aus", tone: "danger" },
  rebuilding: { label: "Wird neu aufgesetzt", tone: "warning" },
  running: { label: "Läuft", tone: "success" },
  starting: { label: "Startet", tone: "warning" },
  stopping: { label: "Stoppt", tone: "warning" },
  unknown: { label: "Unbekannt", tone: "neutral" }
};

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
    default:
      return { label: "Noch nicht geprüft", tone: "neutral" };
  }
}

/** Second line of a backend row, e.g. "Port 3000 · 38 ms" or "Port 3002 · Prozess läuft nicht". */
export function serviceMeta(service: MonitoredService) {
  const target = serviceTarget(service.healthUrl);
  if (!service.enabled) return `${target} · Pausiert`;

  const reason = reasonText(service);
  if (reason) return `${target} · ${reason}`;
  if (service.lastCheck?.latencyMs != null) return `${target} · ${formatMs(service.lastCheck.latencyMs)}`;
  return target;
}

export const SOURCE_LABEL: Record<MonitoredService["source"], string> = {
  discovered: "Erkannt",
  manual: "Manuell",
  self: "Dieses Backend"
};
