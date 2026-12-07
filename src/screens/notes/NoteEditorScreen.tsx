import { NavigationAction, useNavigation, usePreventRemove } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { Dialog } from "../../components/ui/Dialog";
import { Button } from "../../components/ui/Button";
import { NoteDraft, NoteEditorForm } from "../../components/notes/NoteEditorForm";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useCreateNote, useNote, useUpdateNote } from "../../hooks/useNotes";
import { NoteRoutes, NotesNavigation } from "../../navigation/noteRoutes";

type NoteEditorScreenProps = {
  navigation: NotesNavigation;
  route: { params?: NoteRoutes["NoteEditor"] };
};

const EMPTY_DRAFT: NoteDraft = { content: "", tags: [], title: "" };

/** Creates a note, or edits one when a `noteId` is given. Asks before unsaved changes are thrown away. */
export function NoteEditorScreen({ navigation, route }: NoteEditorScreenProps) {
  const noteId = route.params?.noteId;
  const stackNavigation = useNavigation();
  const query = useNote(noteId);
  const create = useCreateNote();
  const update = useUpdateNote();
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmAction, setConfirmAction] = useState<NavigationAction | null>(null);

  // Leaving is only blocked while there are unsaved changes, so a finished save can go back right away.
  usePreventRemove(dirty && !saved, ({ data }) => setConfirmAction(data.action));
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [navigation, saved]);

  if (noteId && query.isLoading) return <StateView title="Notiz wird geladen" type="loading" />;
  if (noteId && !query.data) {
    return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Notiz konnte nicht geladen werden" type="error" />;
  }

  const initial: NoteDraft = query.data ? { content: query.data.content, tags: query.data.tags, title: query.data.title } : EMPTY_DRAFT;
  const isSaving = create.isPending || update.isPending;

  const save = (draft: NoteDraft) => {
    const onSuccess = () => setSaved(true);
    if (noteId) update.mutate({ id: noteId, patch: draft }, { onSuccess });
    else create.mutate(draft, { onSuccess });
  };

  return (
    <>
      <NoteEditorForm initial={initial} isEditing={Boolean(noteId)} isSaving={isSaving} onClose={() => navigation.goBack()} onDirtyChange={setDirty} onSave={save} />

      <Dialog onClose={() => setConfirmAction(null)} visible={Boolean(confirmAction)}>
        <Text variant="h4">Änderungen verwerfen?</Text>
        <Text tone="soft" variant="body">
          Deine Änderungen an dieser Notiz sind noch nicht gespeichert.
        </Text>
        <Button block onPress={() => setConfirmAction(null)}>
          Weiter bearbeiten
        </Button>
        <Button
          block
          onPress={() => {
            const action = confirmAction;
            setConfirmAction(null);
            if (action) stackNavigation.dispatch(action);
          }}
          variant="danger-text"
        >
          Verwerfen
        </Button>
      </Dialog>
    </>
  );
}
