import type { SessionLike } from "../health/sleepSessions";

const MS_PER_HOUR = 3_600_000;
/** A session longer than this is a broken row (a missing end time), not a night. */
const MAX_SESSION_HOURS = 20;
const NOT_A_SLEEP_FILE = "Das ist keine Schlafdatei von Samsung Health. Wähle die Datei com.samsung.shealth.sleep mit der Endung .csv aus dem Export.";
const ZIP_FILE = "Das ist die ZIP Datei des Exports. Entpacke sie zuerst (in Eigene Dateien die Datei antippen, Entpacken) und wähle dann die Datei com.samsung.shealth.sleep mit der Endung .csv.";
const NO_ROWS = "In der Datei stehen keine Schlafzeiten.";

/** A file the user picked that cannot be read as a Samsung Health sleep export. The message is German and shown as it is. */
export class SleepFileError extends Error {}

/** Cells of one CSV line, with quotes. Samsung writes plain commas, quotes are only handled for safety. */
function splitLine(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else cell += char;
  }
  cells.push(cell);
  return cells.map((value) => value.trim());
}

/** The column called `name`, also with a prefix like `com.samsung.health.sleep.start_time`. Columns like `original_bed_time` never match. */
function columnOf(header: string[], name: string) {
  const exact = header.indexOf(name);
  return exact >= 0 ? exact : header.findIndex((column) => column.endsWith(`.${name}`));
}

/** Samsung writes "2026-12-20 22:41:00.000". With an offset column the text is UTC, without one it is the phone's own time. */
function instantOf(raw: string | undefined, isUtc: boolean) {
  if (!raw) return null;
  if (/^\d{12,}$/.test(raw)) return Number(raw);
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(raw);
  if (!match) return null;

  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0));
  return isUtc ? Date.UTC(year, month - 1, day, hour, minute, second) : new Date(year, month - 1, day, hour, minute, second).getTime();
}

/**
 * Sleep sessions of the CSV that Samsung Health exports (Einstellungen, Persönliche Daten herunterladen), the file
 * `com.samsung.shealth.sleep....csv`. The first line of that file is a note, the header follows. A column `time_offset`
 * means the times are UTC (that is how Samsung writes them), without it they are taken as the phone's local time. Rows with
 * a missing or impossible time are skipped. Throws a `SleepFileError` when the text is no such file.
 */
export function parseSamsungSleepCsv(text: string): SessionLike[] {
  if (text.startsWith("PK")) throw new SleepFileError(ZIP_FILE);

  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => {
    const header = splitLine(line);
    return columnOf(header, "start_time") >= 0 && columnOf(header, "end_time") >= 0;
  });
  if (headerIndex < 0) throw new SleepFileError(NOT_A_SLEEP_FILE);

  const header = splitLine(lines[headerIndex]);
  const startColumn = columnOf(header, "start_time");
  const endColumn = columnOf(header, "end_time");
  const isUtc = columnOf(header, "time_offset") >= 0;
  const sessions: SessionLike[] = [];

  for (const line of lines.slice(headerIndex + 1)) {
    if (!line.trim()) continue;
    const cells = splitLine(line);
    const start = instantOf(cells[startColumn], isUtc);
    const end = instantOf(cells[endColumn], isUtc);
    if (start === null || end === null || end <= start || end - start > MAX_SESSION_HOURS * MS_PER_HOUR) continue;
    sessions.push({ endTime: new Date(end).toISOString(), startTime: new Date(start).toISOString() });
  }

  if (sessions.length === 0) throw new SleepFileError(NO_ROWS);
  return sessions;
}
