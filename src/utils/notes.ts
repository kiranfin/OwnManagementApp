import type { TagTone } from "../components/ui/Tag";
import { Note } from "../types";

const PREVIEW_LENGTH = 140;
const MAX_TAG_LENGTH = 48;
const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 6;

const MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

/** Tones a tag can get. The accent tone is left out, it belongs to the interface. */
const TAG_TONES: TagTone[] = ["green", "amber", "teal", "plum", "blue", "red", "stone"];

const CHECKLIST_LINE = /^(\s*[-*+]\s+)\[( |x|X)\]\s+(.*)$/;
const FENCE_LINE = /^\s*(```|~~~)/;

export type NoteSegment =
  | { kind: "markdown"; text: string }
  | { kind: "check"; checked: boolean; lineIndex: number; text: string };

/** Plain text of the first lines of a note, without markdown syntax, for list rows. */
export function previewText(content: string, maxLength = PREVIEW_LENGTH): string {
  const lines = content
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s*(```|~~~).*$/, "")
        .replace(/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/, "")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/^\s*#{1,6}\s+/, "")
        .replace(/^\s*>\s?/, "")
        .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/, "")
        .replace(/^\s*([-*+]|\d+\.)\s+/, "")
        .replace(/\|/g, " ")
        .replace(/(\*\*|__|\*|_|~~|`)/g, "")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean);
  const text = lines.join(" ");

  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}

/** Tags from a comma or line separated input: trimmed, lowercase, without "#", no duplicates. */
export function parseTags(input: string): string[] {
  const tags: string[] = [];

  for (const part of input.split(/[,\n]/)) {
    const tag = part.trim().replace(/^#+/, "").trim().toLowerCase().slice(0, MAX_TAG_LENGTH);
    if (tag && !tags.includes(tag)) tags.push(tag);
  }

  return tags;
}

/** All tags used by the notes, sorted alphabetically without duplicates. */
export function collectTags(notes: Note[]): string[] {
  return Array.from(new Set(notes.flatMap((note) => note.tags))).sort((a, b) => a.localeCompare(b, "de"));
}

/** The same tag always gets the same color, so lists stay calm between visits. */
export function tagTone(tag: string): TagTone {
  let hash = 0;
  for (const char of tag) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return TAG_TONES[hash % TAG_TONES.length];
}

/** Pinned first, then the latest change first. Same order as the backend. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Splits the markdown into text blocks and checklist items. Items keep their line index, so a tap can
 * change exactly that line. Lines inside code fences are never treated as checklist items.
 */
export function splitChecklist(content: string): NoteSegment[] {
  const segments: NoteSegment[] = [];
  let buffer: string[] = [];
  let inFence = false;

  const flush = () => {
    const text = buffer.join("\n");
    if (text.trim()) segments.push({ kind: "markdown", text });
    buffer = [];
  };

  content.split("\n").forEach((rawLine, lineIndex) => {
    const line = rawLine.replace(/\r$/, "");
    if (FENCE_LINE.test(line)) inFence = !inFence;
    const match = inFence ? null : CHECKLIST_LINE.exec(line);

    if (!match) {
      buffer.push(line);
      return;
    }

    flush();
    segments.push({ checked: match[2] !== " ", kind: "check", lineIndex, text: match[3] });
  });
  flush();

  return segments;
}

/** Ticks or unticks the checklist item in this line. Other lines stay as they are. */
export function toggleChecklistItem(content: string, lineIndex: number): string {
  const lines = content.split("\n");
  const line = lines[lineIndex];
  if (line === undefined) return content;

  const match = CHECKLIST_LINE.exec(line.replace(/\r$/, ""));
  if (!match) return content;

  lines[lineIndex] = line.replace(/\[( |x|X)\]/, match[2] === " " ? "[x]" : "[ ]");
  return lines.join("\n");
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayDifference(date: Date, now: Date) {
  return Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
}

function shortDate(date: Date, now: Date) {
  const base = `${date.getDate()}. ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base} ${date.getFullYear()}`;
}

function clock(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Short date for list rows: "Heute", "Gestern", "Mi, 2. Dez." within the last week, else "28. Nov.". */
export function relativeDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const days = dayDifference(date, now);

  if (days <= 0) return "Heute";
  if (days === 1) return "Gestern";
  if (days <= RECENT_DAYS) return `${WEEKDAYS[date.getDay()]}, ${shortDate(date, now)}`;
  return shortDate(date, now);
}

/** Line below the title of a note: "Bearbeitet gestern, 21:14". */
export function editedLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const days = dayDifference(date, now);

  if (days <= 0) return `Bearbeitet heute, ${clock(date)}`;
  if (days === 1) return `Bearbeitet gestern, ${clock(date)}`;
  return `Bearbeitet am ${shortDate(date, now)}`;
}
