import { ScrollView, View } from "react-native";
import { useNote, useUpdateNote } from "../../../hooks/useNotes";
import { Note } from "../../../types";
import { editedLabel, tagTone, toggleChecklistItem } from "../../../utils/notes";
import { Pencil, Pin, PinOff, Trash2 } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { StateView } from "../../ui/StateView";
import { Tag } from "../../ui/Tag";
import { Text } from "../../ui/Text";
import { NoteBody } from "../NoteBody";

type NoteReaderProps = {
  noteId: string;
  onDelete: (note: Note) => void;
  onEdit: (note: Note) => void;
  onTogglePin: (note: Note) => void;
};

/** The reading pane beside the list: the selected note, its checklist can be ticked right here. */
export function NoteReader({ noteId, onDelete, onEdit, onTogglePin }: NoteReaderProps) {
  const query = useNote(noteId);
  const update = useUpdateNote();
  const note = query.data;

  if (query.isLoading) return <StateView title="Notiz wird geladen" type="loading" />;
  if (!note) {
    return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Notiz konnte nicht geladen werden" type="error" />;
  }

  return (
    <ScrollView className="flex-1">
      <View className="gap-4 px-7 py-5">
        <View className="flex-row items-center justify-end">
          <Text className="pr-2" tone="muted" variant="bodyS">
            {editedLabel(note.updatedAt)}
          </Text>
          <IconButton accessibilityLabel={note.pinned ? "Lösen" : "Anheften"} active={note.pinned} icon={note.pinned ? PinOff : Pin} onPress={() => onTogglePin(note)} tone="plain" />
          <IconButton accessibilityLabel="Bearbeiten" icon={Pencil} onPress={() => onEdit(note)} tone="plain" />
          <IconButton accessibilityLabel="Löschen" icon={Trash2} onPress={() => onDelete(note)} tone="plain" />
        </View>
        <View className="w-full max-w-[720px] gap-3 self-center">
          <Text variant="h1">{note.title}</Text>
          {note.tags.length ? (
            <View className="flex-row flex-wrap gap-1.5 border-b border-line pb-4">
              {note.tags.map((tag) => (
                <Tag key={tag} label={tag} tone={tagTone(tag)} />
              ))}
            </View>
          ) : null}
          <NoteBody content={note.content} onToggleItem={(lineIndex) => update.mutate({ id: note.id, patch: { content: toggleChecklistItem(note.content, lineIndex) } })} />
        </View>
      </View>
    </ScrollView>
  );
}
