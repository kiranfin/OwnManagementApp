import { Text } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Muted, Title } from "../../components/ui/Typography";
import { Todo } from "../../types";

export function TodoDetailScreen({ route }: { route: { params: { todo: Todo } } }) {
  const todo = route.params.todo;

  return (
    <Screen>
      <Title>{todo.title}</Title>
      <Card>
        <Text>{todo.description ?? "Keine Beschreibung"}</Text>
        <Muted>{todo.status}</Muted>
      </Card>
    </Screen>
  );
}
