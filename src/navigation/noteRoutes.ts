/** Routes of the notes module, registered in both the Heute and the Module stack. */
export type NoteRoutes = {
  NoteDetail: { noteId: string };
  /** Without `noteId` the editor creates a new note. */
  NoteEditor: { noteId?: string } | undefined;
  NotesList: undefined;
};

/** The few navigation calls the notes screens need. Kept small so the screens do not depend on one stack. */
export type NotesNavigation = {
  goBack(): void;
  navigate(route: "NoteDetail", params: NoteRoutes["NoteDetail"]): void;
  navigate(route: "NoteEditor", params?: NoteRoutes["NoteEditor"]): void;
  replace(route: "NoteDetail", params: NoteRoutes["NoteDetail"]): void;
};
