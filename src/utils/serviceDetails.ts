import { MonitoredService } from "../types";
import { isServiceKind } from "./checkKinds";
import { formatBytes, formatMs, formatPercent, formatSpan } from "./server";
import { certDaysLeft } from "./serviceText";

export type DetailStat = { label: string; value: string };
export type DetailRow = { label: string; value: string };

const NEW = "Neu";
const NO_DATA = "k. A.";

const uptime = (value: number | null) => (value != null ? formatPercent(value, 1) : NEW);
const latency = (value: number | null | undefined) => (value != null ? formatMs(value) : NO_DATA);

function dayMonth(iso: string) {
  const date = new Date(iso);
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.`;
}

/** Three numbers under the status, chosen by kind: players and ping for Minecraft, restarts and RAM for units. */
export function detailStats(service: MonitoredService): DetailStat[] {
  const details = service.lastCheck?.details;
  const uptime24h = { label: "Uptime 24 h", value: uptime(service.uptime24h) };

  if (service.kind === "minecraft") {
    const players = details?.players;
    return [{ label: "Spieler", value: players ? `${players.online} / ${players.max}` : NO_DATA }, uptime24h, { label: "Ping", value: latency(service.lastCheck?.latencyMs) }];
  }
  if (isServiceKind(service.kind)) {
    const restarts = details?.restarts;
    const memory = details?.memoryBytes;
    return [uptime24h, { label: "Neustarts", value: restarts != null ? String(restarts) : NO_DATA }, { label: "RAM", value: memory != null ? formatBytes(memory, 0) : NO_DATA }];
  }

  const sevenDays = { label: "7 Tage", value: uptime(service.uptime7d) };
  if (service.kind === "tcp") return [uptime24h, sevenDays, { label: "Verbindung", value: latency(service.lastCheck?.latencyMs) }];
  return [uptime24h, sevenDays, { label: "Ø Antwort", value: service.avgLatency24h != null ? formatMs(service.avgLatency24h) : NO_DATA }];
}

/** "Kiranfin, Lukas und 18 mehr": the names the server shows and how many it leaves out. */
export function playerNames(sample: string[], online: number) {
  const rest = Math.max(0, online - sample.length);
  if (!sample.length) return null;
  if (rest > 0) return `${sample.join(", ")} und ${rest} mehr`;
  return sample.length === 1 ? sample[0] : `${sample.slice(0, -1).join(", ")} und ${sample[sample.length - 1]}`;
}

function certificateRow(service: MonitoredService, now: number): DetailRow | null {
  const expires = service.lastCheck?.details?.certExpiresAt;
  const days = certDaysLeft(service.lastCheck?.details, now);
  if (!expires || days === null) return null;
  return { label: "Zertifikat", value: `${days === 1 ? "noch 1 Tag" : `noch ${days} Tage`}, bis ${dayMonth(expires)}` };
}

function activeSinceRow(service: MonitoredService, now: number): DetailRow | null {
  const since = service.lastCheck?.details?.activeSince;
  return since ? { label: "Aktiv seit", value: formatSpan(since, now) } : null;
}

/** The label-value rows of the card under the chart, only those the last check has an answer for. */
export function detailRows(service: MonitoredService, now = Date.now()): DetailRow[] {
  const details = service.lastCheck?.details;
  const rows: (DetailRow | null)[] = [];

  switch (service.kind) {
    case "http":
      rows.push({ label: "Adresse", value: service.target }, certificateRow(service, now));
      if (details?.redirectedTo) rows.push({ label: "Weiterleitung", value: `${details.redirectedTo}${service.options.followRedirects ? ", wird gefolgt" : ""}` });
      break;
    case "minecraft":
      rows.push({ label: "Adresse", value: service.target });
      if (details?.version) rows.push({ label: "Version", value: details.version });
      if (details?.motd) rows.push({ label: "MOTD", value: details.motd });
      if (details?.players?.sample?.length) rows.push({ label: "Gerade online", value: playerNames(details.players.sample, details.players.online) ?? "" });
      break;
    case "tcp":
      rows.push({ label: "Adresse", value: service.target }, { label: "Prüfung", value: "Nimmt der Port Verbindungen an" });
      break;
    case "systemd":
      rows.push({ label: "Unit", value: service.target }, { label: "Art", value: "systemd" }, activeSinceRow(service, now));
      break;
    case "docker":
      rows.push({ label: "Container", value: service.target }, { label: "Art", value: "Docker" }, activeSinceRow(service, now));
      if (details?.image) rows.push({ label: "Image", value: details.image });
      break;
  }

  return rows.filter((row): row is DetailRow => row !== null);
}

/** The small line under "Regelmäßig prüfen": how often and what counts as online or when it warns. */
export function checkSchedule(service: MonitoredService) {
  switch (service.kind) {
    case "minecraft":
      return `Jede Minute${service.options.trackPlayers === false ? "" : ", mit Spielerzahl"}`;
    case "tcp":
      return `Jede Minute, Timeout ${service.timeoutMs / 1000} s`;
    case "systemd":
    case "docker":
      return `Jede Minute, warnt bei mehr als ${service.options.restartWarnPerHour ?? 3} Neustarts pro Stunde`;
    case "http": {
      const expect = { "200": "nur bei Status 200", "2xx": "bei jedem 2xx Status", json: "bei status: ok im JSON" }[service.expect];
      return `Jede Minute, online ${expect}`;
    }
  }
}
