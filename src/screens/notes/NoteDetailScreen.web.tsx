import { DesktopNotes } from "../../components/notes/desktop/DesktopNotes";
import { NoteRoutes, NotesNavigation } from "../../navigation/noteRoutes";

/** A link to one note opens the notes page of the window with that note selected. */
export function NoteDetailScreen({ navigation, route }: { navigation: NotesNavigation; route: { params: NoteRoutes["NoteDetail"] } }) {
  return <DesktopNotes initialNoteId={route.params.noteId} key={route.params.noteId} navigation={navigation} />;
}
