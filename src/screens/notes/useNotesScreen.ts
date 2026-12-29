import { useState } from "react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useDeleteNote, useNotes, useTogglePin } from "../../hooks/useNotes";
import { collectTags } from "../../utils/notes";

const SEARCH_DELAY_MS = 300;

function subtitle(count: number) {
  if (count === 0) return "Noch keine Notizen";
  return count === 1 ? "1 Notiz" : `${count} Notizen`;
}

/** Everything the list of notes knows apart from its layout: search, tag filter, the two groups and their actions. */
export function useNotesScreen() {
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string | undefined>();
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const filtering = Boolean(debouncedSearch || tag);

  // The unfiltered list also provides the tag chips, so they stay while a tag filter is active.
  const all = useNotes();
  const filtered = useNotes({ search: debouncedSearch || undefined, tag }, filtering);
  const query = filtering ? filtered : all;
  const togglePin = useTogglePin();
  const deleteNote = useDeleteNote();
  const notes = query.data ?? [];

  return {
    all,
    deleteNote,
    filtering,
    notes,
    others: notes.filter((note) => !note.pinned),
    pinned: notes.filter((note) => note.pinned),
    query,
    search,
    setSearch,
    setTag,
    subtitle: subtitle(all.data?.length ?? 0),
    tag,
    tags: collectTags(all.data ?? []),
    togglePin
  };
}
