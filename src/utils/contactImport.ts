import { ImportBirthdayEntry } from "../api/birthdays.api";
import { Birthday } from "../types";
import { daysInBirthdayMonth } from "./birthdays";

/** The part of a device contact the import needs. `month` is 1 to 12, whoever reads the contacts converts it. */
export type ContactBirthday = {
  birthday?: { day?: number | null; month?: number | null; year?: number | null } | null;
  name?: string | null;
};

/** Most entries the backend takes in one import. */
export const MAX_IMPORT_ENTRIES = 200;
/** Contacts without a known year often carry a placeholder year long ago (Apple uses 1604), those are dropped. */
const EARLIEST_YEAR = 1900;
const MAX_NAME_LENGTH = 80;

/** Same person on the same day, ignoring case and extra spaces. Used to hide people who are already in the list. */
export function duplicateKey(entry: { day: number; month: number; name: string }) {
  return `${entry.name.trim().replace(/\s+/g, " ").toLocaleLowerCase("de")}|${entry.month}|${entry.day}`;
}

/** The entry of a contact, null when it has no name or no usable birthday. */
export function contactToEntry(contact: ContactBirthday, now = new Date()): ImportBirthdayEntry | null {
  const name = contact.name?.trim().replace(/\s+/g, " ").slice(0, MAX_NAME_LENGTH);
  const { day, month, year } = contact.birthday ?? {};
  if (!name || !day || !month || !Number.isInteger(day) || !Number.isInteger(month) || month < 1 || month > 12) return null;

  const knownYear = year && Number.isInteger(year) && year >= EARLIEST_YEAR && year <= now.getFullYear() ? year : undefined;
  if (day < 1 || day > daysInBirthdayMonth(month, knownYear ?? null)) return null;

  return { day, month, name, ...(knownYear ? { year: knownYear } : {}) };
}

/** What the import list offers: usable contacts, one per person and day, without people already saved, sorted by name. */
export function importCandidates(contacts: ContactBirthday[], existing: Pick<Birthday, "day" | "month" | "name">[], now = new Date()) {
  const known = new Set(existing.map(duplicateKey));
  const seen = new Set<string>();
  const entries: ImportBirthdayEntry[] = [];

  for (const contact of contacts) {
    const entry = contactToEntry(contact, now);
    if (!entry) continue;
    const key = duplicateKey(entry);
    if (known.has(key) || seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }

  return entries.sort((a, b) => a.name.localeCompare(b.name, "de"));
}

/** Splits the chosen entries into the chunks the backend accepts. */
export function importChunks(entries: ImportBirthdayEntry[]) {
  const chunks: ImportBirthdayEntry[][] = [];
  for (let start = 0; start < entries.length; start += MAX_IMPORT_ENTRIES) chunks.push(entries.slice(start, start + MAX_IMPORT_ENTRIES));
  return chunks;
}
