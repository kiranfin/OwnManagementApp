import Markdown from "react-native-markdown-display";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Muted, Title } from "../../components/ui/Typography";
import { Note } from "../../types";

export function NoteDetailScreen({ route }: { route: { params: { note: Note } } }) {
  const note = route.params.note;

  return (
    <Screen>
      <Title>{note.title}</Title>
      <Muted>{note.tags.join(", ")}</Muted>
      <Card>
        <Markdown>{note.content}</Markdown>
      </Card>
    </Screen>
  );
}
