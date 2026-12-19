import { Fragment } from "react";
import { Pressable, View } from "react-native";
import { Note } from "../../types";
import { previewText } from "../../utils/notes";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink } from "../today/TodayWidget";
import { Pin } from "../ui/icons";
import { Text } from "../ui/Text";

const TONE = "surface";
const VISIBLE_NOTES = 3;
/** A single pinned note gets more of its text than several do, so the widget keeps about the same height. */
const PREVIEW = { single: { length: 240, lines: 4 }, several: { length: 120, lines: 2 } };

type TodayNotesWidgetProps = {
  /** Pinned notes from the dashboard, newest change first. */
  notes: Note[];
  /** Long press on the widget: a new note. */
  onCreate: () => void;
  onOpen: (note: Note) => void;
  onShowAll: () => void;
};

/** One pinned note: title and the start of its text without markdown. */
function NoteEntry({ lines, maxLength, note, onOpen }: { lines: number; maxLength: number; note: Note; onOpen: () => void }) {
  const preview = previewText(note.content, maxLength);

  return (
    <Pressable accessibilityRole="button" className="min-h-11 justify-center gap-0.5 py-2 active:opacity-70" onPress={onOpen}>
      <Text numberOfLines={1} variant="h6">
        {note.title}
      </Text>
      {preview ? (
        <Text numberOfLines={lines} tone="soft" variant="bodyS">
          {preview}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Pinned notes on Heute: up to three, each with the start of its text. Renders nothing when no note is pinned. */
export function TodayNotesWidget({ notes, onCreate, onOpen, onShowAll }: TodayNotesWidgetProps) {
  if (!notes.length) return null;

  const preview = notes.length === 1 ? PREVIEW.single : PREVIEW.several;

  return (
    <TodayWidget createLabel="Notiz anlegen" onCreate={onCreate} tone={TONE}>
      <TodayWidgetHeader icon={Pin} right={<TodayWidgetLink label="Alle" onPress={onShowAll} tone={TONE} />} title="Angeheftet" tone={TONE} />
      <View>
        {notes.slice(0, VISIBLE_NOTES).map((note, index) => (
          <Fragment key={note.id}>
            {index > 0 ? <View className="h-px bg-line" /> : null}
            <NoteEntry lines={preview.lines} maxLength={preview.length} note={note} onOpen={() => onOpen(note)} />
          </Fragment>
        ))}
      </View>
    </TodayWidget>
  );
}
