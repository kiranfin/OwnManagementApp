import { Text } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Muted, Title } from "../../components/ui/Typography";
import { Todo } from "../../types";

function formatDateTime(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString("de-DE", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "2-digit", year: "numeric" });
}

export function TodoDetailScreen({ route }: { route: { params: { todo: Todo } } }) {
  const todo = route.params.todo;

  return (
    <Screen>
      <Title>{todo.title}</Title>
      <Card>
        <Text>{todo.description ?? "Keine Beschreibung"}</Text>
        {todo.startAt ? <Muted>Start: {formatDateTime(todo.startAt)}</Muted> : null}
        {todo.endAt ? <Muted>Ende: {formatDateTime(todo.endAt)}</Muted> : null}
        <Muted>{todo.status}</Muted>
      </Card>
    </Screen>
  );
}
