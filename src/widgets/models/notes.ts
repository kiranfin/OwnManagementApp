import type { TagTone } from "../../components/ui/Tag";
import { Note } from "../../types";
import { editedLabel, previewText, sortNotes, splitChecklist, tagTone } from "../../utils/notes";

export type NoteCheck = { checked: boolean; lineIndex: number; text: string };

export type NoteCard = {
  /** Checklist items, open ones first. `lineIndex` is the line of the note a tap changes. */
  checks: NoteCheck[];
  done: number;
  /** "2 von 8 erledigt, bearbeitet gestern, 21:14". */
  footer: string;
  id: string;
  /** Plain text of the start of the note. */
  preview: string;
  tags: { name: string; tone: TagTone }[];
  title: string;
};

export type NotesWidgetView = {
  /** The note shown with its checklist: the first pinned one that has one, else the first pinned note. */
  focus: { card: NoteCard; position: number } | null;
  /** Pinned notes, newest edit first. */
  pinned: NoteCard[];
};

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function cardFor(note: Note, now: Date): NoteCard {
  const checks = splitChecklist(note.content).flatMap((segment) => (segment.kind === "check" ? [{ checked: segment.checked, lineIndex: segment.lineIndex, text: segment.text }] : []));
  const done = checks.filter((check) => check.checked).length;
  const edited = lowerFirst(editedLabel(note.updatedAt, now));
  return {
    checks: [...checks.filter((check) => !check.checked), ...checks.filter((check) => check.checked)],
    done,
    footer: checks.length ? `${done} von ${checks.length} erledigt, ${edited}` : edited,
    id: note.id,
    preview: previewText(note.content),
    tags: note.tags.map((name) => ({ name, tone: tagTone(name) })),
    title: note.title
  };
}

/** What the Notizen widget shows: the pinned notes, and the one whose checklist can be ticked. */
export function buildNotesView(notes: Note[], now: Date): NotesWidgetView {
  const pinned = sortNotes(notes.filter((note) => note.pinned)).map((note) => cardFor(note, now));
  const index = Math.max(0, pinned.findIndex((card) => card.checks.length > 0));
  return { focus: pinned.length ? { card: pinned[index], position: index + 1 } : null, pinned };
}
