import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { NoteActionsSheet } from "../../components/notes/NoteActionsSheet";
import { NoteDeletionToast } from "../../components/notes/NoteDeletionToast";
import { NoteRow } from "../../components/notes/NoteRow";
import { Chip } from "../../components/ui/Chip";
import { Fab } from "../../components/ui/Fab";
import { NotebookText, Pin, Search } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SearchField } from "../../components/ui/SearchField";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useDeleteNote, useNotes, useTogglePin } from "../../hooks/useNotes";
import { NotesNavigation } from "../../navigation/noteRoutes";
import { useTokens } from "../../theme/useTokens";
import { Note } from "../../types";
import { collectTags } from "../../utils/notes";

const SEARCH_DELAY_MS = 300;

function subtitle(count: number) {
  if (count === 0) return "Noch keine Notizen";
  return count === 1 ? "1 Notiz" : `${count} Notizen`;
}

/** Notes module: search, tag filter, pinned notes first. */
export function NotesScreen({ navigation }: { navigation: NotesNavigation }) {
  const tokens = useTokens();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string | undefined>();
  const [actionsFor, setActionsFor] = useState<Note | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const filtering = Boolean(debouncedSearch || tag);

  // The unfiltered list also provides the tag chips, so they stay while a tag filter is active.
  const all = useNotes();
  const filtered = useNotes({ search: debouncedSearch || undefined, tag }, filtering);
  const query = filtering ? filtered : all;
  const togglePin = useTogglePin();
  const deleteNote = useDeleteNote();

  if (all.isError && !all.data) {
    return <StateView actionLabel="Erneut versuchen" message={all.error.message} onAction={() => all.refetch()} title="Notizen konnten nicht geladen werden" type="error" />;
  }

  const notes = query.data ?? [];
  const pinned = notes.filter((note) => note.pinned);
  const others = notes.filter((note) => !note.pinned);
  const tags = collectTags(all.data ?? []);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearch("");
  };

  const renderRows = (list: Note[]) => (
    <ListGroup>
      {list.map((note) => (
        <NoteRow key={note.id} note={note} onLongPress={() => setActionsFor(note)} onPress={() => navigation.navigate("NoteDetail", { noteId: note.id })} />
      ))}
    </ListGroup>
  );

  return (
    <>
      <View className="flex-1">
        <Screen fab>
          <ScreenHeader
            actions={<IconButton accessibilityLabel="Notizen durchsuchen" active={searchOpen} icon={Search} onPress={searchOpen ? closeSearch : () => setSearchOpen(true)} />}
            onBack={() => navigation.goBack()}
            subtitle={subtitle(all.data?.length ?? 0)}
            title="Notizen"
          />
          <StaleNotice query={all} />

          {searchOpen ? <SearchField autoFocus onChangeText={setSearch} placeholder="Notizen durchsuchen" value={search} /> : null}

          {tags.length ? (
            <ScrollView contentContainerClassName="gap-2" horizontal showsHorizontalScrollIndicator={false}>
              <Chip active={!tag} label="Alle" onPress={() => setTag(undefined)} />
              {tags.map((entry) => (
                <Chip active={tag === entry} key={entry} label={entry} onPress={() => setTag(tag === entry ? undefined : entry)} />
              ))}
            </ScrollView>
          ) : null}

          {query.isLoading ? <SkeletonRows /> : null}
          {query.isError ? (
            <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Suche fehlgeschlagen" type="empty" />
          ) : null}

          {!query.isLoading && !query.isError && notes.length === 0 ? (
            filtering ? (
              <StateView icon={Search} message="Probier einen anderen Suchbegriff oder ein anderes Tag." title="Nichts gefunden" />
            ) : (
              <StateView actionLabel="Notiz anlegen" icon={NotebookText} message="Markdown mit Überschriften, Tabellen und Checklisten." onAction={() => navigation.navigate("NoteEditor")} title="Noch keine Notizen" />
            )
          ) : null}

          {pinned.length ? (
            <View className="gap-2">
              <View className="flex-row items-center gap-1.5 px-1">
                <Pin color={tokens.accentText} size={16} />
                <Text variant="h6">Angeheftet</Text>
              </View>
              {renderRows(pinned)}
            </View>
          ) : null}

          {others.length ? (
            <View className="gap-2">
              <Text className="px-1" variant="h6">
                {"Alle Notizen "}
                <Text tabular tone="muted" variant="h6">
                  {others.length}
                </Text>
              </Text>
              {renderRows(others)}
            </View>
          ) : null}
        </Screen>

        <View className="absolute inset-x-4 bottom-4" pointerEvents="box-none">
          <Fab label="Notiz" onPress={() => navigation.navigate("NoteEditor")} />
        </View>
        <NoteDeletionToast />
      </View>

      <NoteActionsSheet note={actionsFor} onClose={() => setActionsFor(null)} onDelete={deleteNote} onTogglePin={(note) => togglePin.mutate(note)} />
    </>
  );
}
