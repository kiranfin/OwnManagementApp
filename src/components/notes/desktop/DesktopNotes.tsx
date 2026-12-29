import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Screen } from "../../layout/Screen";
import { NoteListItem } from "./NoteListItem";
import { NoteReader } from "./NoteReader";
import { Chip, ChipRow } from "../../ui/Chip";
import { NotebookText, Pin, PinOff, Plus, Search, Trash2 } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { SearchField } from "../../ui/SearchField";
import { SkeletonRows } from "../../ui/Skeleton";
import { StaleNotice } from "../../ui/StaleNotice";
import { StateView } from "../../ui/StateView";
import { Text } from "../../ui/Text";
import { useContextMenuStore } from "../../../desktop/contextMenu.store";
import { NotesNavigation } from "../../../navigation/noteRoutes";
import { Note } from "../../../types";
import { useNotesScreen } from "../../../screens/notes/useNotesScreen";

type DesktopNotesProps = {
  /** The note to show first, for links that point at one note. */
  initialNoteId?: string;
  navigation: NotesNavigation;
};

/** Notes in the Windows app: the list on the left, the selected note to read beside it. */
export function DesktopNotes({ initialNoteId, navigation }: DesktopNotesProps) {
  const { all, deleteNote, filtering, notes, others, pinned, query, search, setSearch, setTag, tag, tags, togglePin } = useNotesScreen();
  const [pickedId, setPickedId] = useState<string | null>(initialNoteId ?? null);

  if (all.isError && !all.data) {
    return <StateView actionLabel="Erneut versuchen" message={all.error.message} onAction={() => all.refetch()} title="Notizen konnten nicht geladen werden" type="error" />;
  }

  // A note that was deleted or filtered away gives its place to the first one of the list.
  const listed = [...pinned, ...others];
  const selectedId = listed.some((note) => note.id === pickedId) ? pickedId : (listed[0]?.id ?? null);

  const edit = (note: Note) => navigation.navigate("NoteEditor", { noteId: note.id });
  const openMenu = (note: Note, x: number, y: number) =>
    useContextMenuStore.getState().open({
      items: [
        { icon: note.pinned ? PinOff : Pin, label: note.pinned ? "Lösen" : "Anheften", onSelect: () => togglePin.mutate(note) },
        { danger: true, icon: Trash2, label: "Löschen", onSelect: () => void deleteNote(note) }
      ],
      x,
      y
    });

  const group = (title: string, items: Note[]) =>
    items.length ? (
      <View className="gap-0.5">
        <Text className="px-3 pb-1 pt-2" tone="muted" variant="caption">
          {title}
        </Text>
        {items.map((note) => (
          <NoteListItem key={note.id} note={note} onMenu={openMenu} onPress={() => setPickedId(note.id)} selected={note.id === selectedId} />
        ))}
      </View>
    ) : null;

  return (
    <Screen columnWidth="100%" inset={false} onRefresh={() => all.refetch()} scroll={false}>
      <View className="flex-1 flex-row">
        <View className="w-[300px] gap-3 border-r border-line pt-5">
          <View className="flex-row items-center justify-between pl-5 pr-3">
            <Text accessibilityRole="header" variant="h2">
              Notizen
            </Text>
            <IconButton accessibilityLabel="Neue Notiz" icon={Plus} onPress={() => navigation.navigate("NoteEditor")} tone="plain" />
          </View>
          <View className="gap-3 px-4">
            <StaleNotice query={all} />
            <SearchField onChangeText={setSearch} placeholder="Notizen durchsuchen" value={search} />
            {tags.length ? (
              <ChipRow>
                <Chip active={!tag} label="Alle" onPress={() => setTag(undefined)} />
                {tags.map((entry) => (
                  <Chip active={tag === entry} key={entry} label={entry} onPress={() => setTag(tag === entry ? undefined : entry)} />
                ))}
              </ChipRow>
            ) : null}
          </View>
          <ScrollView className="flex-1" contentContainerClassName="px-2 pb-3">
            {query.isLoading ? <SkeletonRows /> : null}
            {query.isError ? <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Suche fehlgeschlagen" type="empty" /> : null}
            {!query.isLoading && !query.isError && !notes.length && filtering ? <StateView icon={Search} message="Probier einen anderen Suchbegriff oder ein anderes Tag." title="Nichts gefunden" /> : null}
            {group("Angeheftet", pinned)}
            {group("Alle Notizen", others)}
          </ScrollView>
        </View>

        <View className="min-w-0 flex-1">
          {selectedId ? (
            <NoteReader key={selectedId} noteId={selectedId} onDelete={(note) => void deleteNote(note)} onEdit={edit} onTogglePin={(note) => togglePin.mutate(note)} />
          ) : !all.isLoading && !filtering ? (
            <StateView actionLabel="Notiz anlegen" icon={NotebookText} message="Markdown mit Überschriften, Tabellen und Checklisten." onAction={() => navigation.navigate("NoteEditor")} title="Noch keine Notizen" />
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
