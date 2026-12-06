import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { notesApi } from "../../api/notes.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StateView } from "../../components/ui/StateView";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { Note } from "../../types";
import { fonts } from "../../theme/fonts";

export function NotesScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const notes = useQuery({ enabled: Boolean(token && userId), queryFn: () => notesApi.list(token), queryKey: ["notes", userId] });
  const pinMutation = useMutation({
    mutationFn: (note: Note) => (note.pinned ? notesApi.unpin(token, note.id) : notesApi.pin(token, note.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  if (notes.isLoading) return <StateView title="Notes werden geladen" type="loading" />;
  if (notes.isError) return <StateView message={notes.error.message} title="Notes konnten nicht geladen werden" type="error" />;

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Notizen</Title>
        <Button onPress={() => navigation.navigate("CreateNote")}>Neue Notiz</Button>
      </View>
      {notes.data?.length ? (
        notes.data.map((note) => (
          <Card key={note.id}>
            <Pressable onPress={() => navigation.navigate("NoteDetail", { note })} style={styles.notePressable}>
              <Text style={styles.noteTitle}>{note.pinned ? "Angeheftet · " : ""}{note.title}</Text>
              <Muted>{note.tags.join(", ") || "Keine Tags"}</Muted>
            </Pressable>
            <Button variant="secondary" loading={pinMutation.isPending} onPress={() => pinMutation.mutate(note)}>
              {note.pinned ? "Lösen" : "Anheften"}
            </Button>
          </Card>
        ))
      ) : (
        <StateView title="Keine Notizen" message="Markdown-Notizen können Tabellen, Checklisten und Bild-URLs speichern." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 10
  },
  notePressable: {
    gap: 4
  },
  noteTitle: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.semibold
  }
});
