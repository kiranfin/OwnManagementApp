import { useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { NoteActionsSheet } from "../../components/notes/NoteActionsSheet";
import { NoteBody } from "../../components/notes/NoteBody";
import { NoteDeletionToast } from "../../components/notes/NoteDeletionToast";
import { MoreHorizontal, Pencil, Pin, PinOff } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Tag } from "../../components/ui/Tag";
import { Text } from "../../components/ui/Text";
import { useDeleteNote, useNote, useTogglePin, useUpdateNote } from "../../hooks/useNotes";
import { NoteRoutes, NotesNavigation } from "../../navigation/noteRoutes";
import { editedLabel, tagTone, toggleChecklistItem } from "../../utils/notes";

type NoteDetailScreenProps = {
  navigation: NotesNavigation;
  route: { params: NoteRoutes["NoteDetail"] };
};

/** A note rendered as markdown. Checklist items can be ticked here, the change is saved at once. */
export function NoteDetailScreen({ navigation, route }: NoteDetailScreenProps) {
  const { noteId } = route.params;
  const query = useNote(noteId);
  const update = useUpdateNote();
  const togglePin = useTogglePin();
  const deleteNote = useDeleteNote();
  const [menuOpen, setMenuOpen] = useState(false);
  const note = query.data;

  if (query.isLoading) return <StateView title="Notiz wird geladen" type="loading" />;
  if (!note) {
    return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Notiz konnte nicht geladen werden" type="error" />;
  }

  return (
    <>
      <View className="flex-1">
        <Screen>
          <ScreenHeader
            actions={
              <>
                <IconButton accessibilityLabel={note.pinned ? "Lösen" : "Anheften"} active={note.pinned} icon={note.pinned ? PinOff : Pin} onPress={() => togglePin.mutate(note)} />
                <IconButton accessibilityLabel="Bearbeiten" icon={Pencil} onPress={() => navigation.navigate("NoteEditor", { noteId: note.id })} />
                <IconButton accessibilityLabel="Mehr" icon={MoreHorizontal} onPress={() => setMenuOpen(true)} />
              </>
            }
            onBack={() => navigation.goBack()}
            title="Notiz"
          />

          <View className="gap-2 px-1 pt-1">
            <Text variant="h2">{note.title}</Text>
            <View className="flex-row flex-wrap items-center gap-1.5">
              {note.tags.map((tag) => (
                <Tag key={tag} label={tag} tone={tagTone(tag)} />
              ))}
              <Text tone="muted" variant="bodyS">
                {editedLabel(note.updatedAt)}
              </Text>
            </View>
          </View>

          <NoteBody content={note.content} onToggleItem={(lineIndex) => update.mutate({ id: note.id, patch: { content: toggleChecklistItem(note.content, lineIndex) } })} />
        </Screen>
        <NoteDeletionToast />
      </View>

      <NoteActionsSheet
        note={menuOpen ? note : null}
        onClose={() => setMenuOpen(false)}
        onDelete={async (target) => {
          await deleteNote(target);
          navigation.goBack();
        }}
        onTogglePin={(target) => togglePin.mutate(target)}
        withPin={false}
      />
    </>
  );
}
