import { AddressCheck, ConnectStage, DiscoveredService } from "../types";

const MAX_NAME_LENGTH = 60;
const MAX_HOST_LENGTH = 253;
const MAX_LABEL_LENGTH = 63;
const LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
const IPV4_PATTERN = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

export type AddressKind = AddressCheck["kind"];

/**
 * The same format rules as the backend (`server-address.ts`), so the field can say "keine IP und keine Domain" while
 * typing, without a request. The backend decides in the end, this only saves the round trip for obvious typos.
 */
export function addressKind(input: string): AddressKind {
  const value = input.trim().toLowerCase();
  const bare = value.startsWith("[") && value.endsWith("]") ? value.slice(1, -1) : value;

  if (IPV4_PATTERN.test(bare)) return "ipv4";
  if (isIpv6(bare)) return "ipv6";

  const host = value.endsWith(".") ? value.slice(0, -1) : value;
  const labels = host.split(".");
  const valid =
    host.length > 0 &&
    host.length <= MAX_HOST_LENGTH &&
    labels.every((label) => label.length <= MAX_LABEL_LENGTH && LABEL_PATTERN.test(label)) &&
    !/^\d+$/.test(labels[labels.length - 1]);

  return valid ? "hostname" : "invalid";
}

function isIpv6(value: string): boolean {
  if (!value.includes(":") || !/^[0-9a-f:.]+$/.test(value)) return false;

  const halves = value.split("::");
  if (halves.length > 2) return false;

  const groups = halves.flatMap((half) => (half === "" ? [] : half.split(":")));
  const tail = groups[groups.length - 1];
  const embedsIpv4 = tail !== undefined && tail.includes(".");
  if (embedsIpv4 && !IPV4_PATTERN.test(tail)) return false;

  const count = groups.length + (embedsIpv4 ? 1 : 0);
  const shapes = groups.slice(0, embedsIpv4 ? -1 : undefined).every((group) => /^[0-9a-f]{1,4}$/.test(group));
  return shapes && (halves.length === 2 ? count < 8 : count === 8);
}

/** "kiranfin.duckdns.org" gives "kiranfin". An IP gives nothing, the user names it. */
export function suggestName(address: string): string {
  const kind = addressKind(address);
  if (kind !== "hostname") return "";

  return address.trim().toLowerCase().split(".")[0].slice(0, MAX_NAME_LENGTH);
}

/** What the line under the address field says, from the backend's check. */
export type AddressNote = { tone: "ok" | "home" | "warning"; text: string };

export function addressNote(check: AddressCheck): AddressNote | null {
  if (check.kind === "hostname" && !check.found) {
    return { text: "Domain nicht gefunden. Prüf die Schreibweise. Wenn die Domain gerade erst angelegt wurde, kannst du trotzdem weitermachen.", tone: "warning" };
  }
  if (check.private) return { text: "Adresse im Heimnetz. Das geht, der Server braucht nur Internet.", tone: "home" };
  if (check.kind === "hostname") {
    const [first, ...rest] = check.resolved;
    return { text: `${check.normalized} zeigt auf ${first}${rest.length ? ` und ${rest.length} weitere` : ""}`, tone: "ok" };
  }
  return null;
}

/** The three steps of the checklist: the script was started, the agent is installed, the first values arrived. */
export type StageRowState = "done" | "active" | "todo" | "failed";
export type StageRow = { key: "started" | "installed" | "values"; label: string; note: string | null; state: StageRowState; time: string | null };

const ROWS = [
  { done: "Befehl gestartet", note: "Sobald du ihn ausführst, geht es hier weiter.", waiting: "Wartet auf den Befehl" },
  { done: "Agent installiert", note: "Lädt Node, legt den Nutzer om-agent an und startet den Dienst.", waiting: "Agent wird installiert" },
  { done: "Erste Werte empfangen", note: "CPU, RAM und Platte kommen gleich.", waiting: "Wartet auf erste Werte" }
] as const;
const ROW_KEYS = ["started", "installed", "values"] as const;

/** How many rows are done. A failed script has been started, so exactly one. */
function doneRows(stage: ConnectStage): number {
  return { enrolled: 2, failed: 1, open: 0, reporting: 3, started: 1 }[stage];
}

/**
 * The checklist for a stage. `times` holds when the app saw each stage (ISO), `expired` stops the spinner of a command that
 * ran out before anything happened. A failed script marks the install row.
 */
export function stageRows(stage: ConnectStage, times: Partial<Record<ConnectStage, string>>, expired = false): StageRow[] {
  const done = doneRows(stage);
  const failed = stage === "failed";
  const seen = [times.started, times.enrolled, times.reporting];

  return ROWS.map((row, index) => {
    const isFailed = failed && index === 1;
    const isDone = index < done && !isFailed;
    const isActive = index === done && !failed && !expired && done < ROWS.length;
    const state: StageRowState = isFailed ? "failed" : isDone ? "done" : isActive ? "active" : "todo";
    // A stage can be skipped over when the app polls, then the next one we saw is the best time we have.
    const time = isDone ? (seen.slice(index).find(Boolean) ?? null) : null;

    return {
      key: ROW_KEYS[index],
      label: isFailed ? "Installation abgebrochen" : isDone ? row.done : row.waiting,
      note: isActive ? row.note : null,
      state,
      time
    };
  });
}

/**
 * The finds step 3 offers: websites that answered on a health route, Minecraft servers and open ports. Units and
 * containers need a look at the form (which unit, which name), so they are left for "Backend hinzufügen".
 */
export function offeredBackends(found: DiscoveredService[]): DiscoveredService[] {
  return found.filter((item) => (item.kind === "http" ? item.healthPath !== null : item.kind === "minecraft" || item.kind === "tcp"));
}

/** "2 weitere Dienste stehen unter Backend hinzufügen", null when everything found is offered. */
export function hiddenNote(found: DiscoveredService[]): string | null {
  const hidden = found.length - offeredBackends(found).length;
  if (hidden <= 0) return null;

  return hidden === 1 ? "1 weiterer Dienst steht unter Backend hinzufügen" : `${hidden} weitere Dienste stehen unter Backend hinzufügen`;
}

/** The keys that start checked: every offered backend. The user unticks, so the set holds what is off. */
export function checkedBackends(offered: DiscoveredService[], off: ReadonlySet<string>): DiscoveredService[] {
  return offered.filter((item) => !off.has(item.key));
}

/** "Fertig" when nothing is picked, else "3 Backends hinzufügen". */
export function addLabel(count: number): string {
  if (count === 0) return "Fertig";
  return count === 1 ? "1 Backend hinzufügen" : `${count} Backends hinzufügen`;
}

/** "3 Backends hinzugefügt" for the toast after the bulk add. */
export function addedLabel(count: number): string {
  return count === 1 ? "1 Backend hinzugefügt" : `${count} Backends hinzugefügt`;
}

/** The tag letters of a pending row: the first two letters of the name, upper case. */
export function pendingShort(name: string): string {
  return (name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2) || "S").toUpperCase();
}
