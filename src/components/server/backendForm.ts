import { CheckKind, CheckOptions, ServiceExpect } from "../../types";
import { isServiceKind } from "../../utils/checkKinds";

export const MINECRAFT_PORT = "25565";
const DEFAULT_CERT_WARN_DAYS = 14;
const DEFAULT_RESTART_WARN_PER_HOUR = 3;
export const DEFAULT_TIMEOUT_MS = 5000;

/** "Zertifikat warnen": 0 turns it off. */
export const CERT_WARN_CHOICES = [0, 7, 14, 30];
export const RESTART_WARN_CHOICES = [2, 3, 5, 10];
export const TIMEOUT_CHOICES = [3000, 5000, 10000];

export const EXPECT_CHOICES: { id: ServiceExpect; label: string }[] = [
  { id: "2xx", label: "Jeder 2xx Status" },
  { id: "200", label: "Nur 200" },
  { id: "json", label: "status: ok im JSON" }
];

const HOST_PORT = /^(?:\[([0-9A-Fa-f:.]+)\]|([A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?)):(\d{1,5})$/;
const UNIT_NAME = /^[A-Za-z0-9@._:][A-Za-z0-9@._:-]{0,99}$/;
const CONTAINER_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;
const MAX_PORT = 65535;

/** What the user typed for the address of a backend: host and port for sockets, one text for everything else. */
export type TargetDraft = { host: string; port: string; text: string };

export const EMPTY_TARGET: TargetDraft = { host: "", port: "", text: "" };

/** A stored target taken apart for the fields of its kind. */
export function draftOf(kind: CheckKind, target: string): TargetDraft {
  if (kind !== "minecraft" && kind !== "tcp") return { ...EMPTY_TARGET, text: target };

  const split = target.lastIndexOf(":");
  if (split <= 0) return { ...EMPTY_TARGET, host: target };
  return { host: target.slice(0, split).replace(/^\[|\]$/g, ""), port: target.slice(split + 1), text: "" };
}

/** The target string the backend stores. An IPv6 host gets its brackets back. */
export function targetOf(kind: CheckKind, draft: TargetDraft) {
  if (kind !== "minecraft" && kind !== "tcp") return draft.text.trim();

  const host = draft.host.trim();
  return `${host.includes(":") ? `[${host}]` : host}:${draft.port.trim()}`;
}

/** Same rules as the backend (`check-target.ts`), so the button only enables for a target it accepts. */
export function isTargetValid(kind: CheckKind, target: string) {
  const text = target.trim();

  if (kind === "http") {
    try {
      const url = new URL(text);
      return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
    } catch {
      return false;
    }
  }
  if (kind === "minecraft" || kind === "tcp") {
    const match = HOST_PORT.exec(text);
    const port = match ? Number(match[3]) : 0;
    return port >= 1 && port <= MAX_PORT;
  }
  return (kind === "systemd" ? UNIT_NAME : CONTAINER_NAME).test(text);
}

/** The settings that the kind reads and the form can change, with the defaults of the backend for the rest. */
export function optionsFor(kind: CheckKind, options: CheckOptions | undefined): CheckOptions {
  if (kind === "http") return { certWarnDays: options?.certWarnDays ?? DEFAULT_CERT_WARN_DAYS, followRedirects: options?.followRedirects ?? false };
  if (kind === "minecraft") return { trackPlayers: options?.trackPlayers ?? true };
  if (isServiceKind(kind)) return { restartWarnPerHour: options?.restartWarnPerHour ?? DEFAULT_RESTART_WARN_PER_HOUR };
  return {};
}

/** The line under "Erweitert" while it is folded. */
export function advancedSummary(kind: CheckKind, options: CheckOptions, expect: ServiceExpect, timeoutMs: number) {
  const timeout = `Timeout ${timeoutMs / 1000} s`;

  if (kind === "http") {
    const label = EXPECT_CHOICES.find((choice) => choice.id === expect)?.label.toLowerCase();
    return `Online ${label}, ${timeout}`;
  }
  if (kind === "minecraft") return `${options.trackPlayers ? "Spielerzahl wird mitgeschrieben" : "Spielerzahl aus"}, ${timeout}`;
  if (isServiceKind(kind)) return `Warnt bei mehr als ${options.restartWarnPerHour} Neustarts pro Stunde`;
  return timeout;
}

/** Whether the kind has a timeout to set. systemd and Docker read local state, so they never wait. */
export function hasTimeout(kind: CheckKind) {
  return !isServiceKind(kind);
}
