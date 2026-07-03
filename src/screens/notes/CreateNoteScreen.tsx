import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { notesApi } from "../../api/notes.api";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";

const markdownTemplate = "# Ueberschrift\n\n- [ ] Aufgabe\n\n| Thema | Status |\n| --- | --- |\n| Beispiel | offen |\n\n![Bild](https://example.com/bild.jpg)";

export function CreateNoteScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState(markdownTemplate);
  const [tags, setTags] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      notesApi.create(token, {
        content,
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        title
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      navigation.goBack();
    },
    onError: (error) => Alert.alert("Note konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });

  return (
    <Screen>
      <Field label="Titel" onChangeText={setTitle} value={title} />
      <Field label="Tags mit Komma trennen" onChangeText={setTags} value={tags} />
      <Field label="Markdown" multiline onChangeText={setContent} value={content} />
      <Muted>Markdown unterstuetzt Ueberschriften, Tabellen, Checklisten, Links und Bild-URLs.</Muted>
      <PrimaryButton disabled={!title.trim()} loading={mutation.isPending} onPress={() => mutation.mutate()}>
        Speichern
      </PrimaryButton>
    </Screen>
  );
}
