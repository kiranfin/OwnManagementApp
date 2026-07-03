import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { StateView } from "../../components/ui/StateView";
import { Muted, Title } from "../../components/ui/Typography";
import { useTodos } from "../../hooks/useTodos";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { Todo } from "../../types";

export function TodosScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const todos = useTodos();
  const queryClient = useQueryClient();
  const completeMutation = useMutation({
    mutationFn: (todo: Todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError) return <StateView message={todos.error.message} title="Todos konnten nicht geladen werden" type="error" />;

  return (
    <Screen>
      <View style={styles.header}>
        <Title>Todos</Title>
        <PrimaryButton onPress={() => navigation.navigate("CreateTodo")}>Neues Todo</PrimaryButton>
      </View>
      {todos.data?.length ? (
        todos.data.map((todo) => (
          <Card key={todo.id}>
            <Pressable onPress={() => navigation.navigate("EditTodo", { todo })} style={styles.todoPressable}>
              <Text style={[styles.todoTitle, todo.status === "DONE" && styles.done]}>{todo.title}</Text>
              <Muted>{todo.area} · {todo.priorityLane.replace("_", " ")}</Muted>
            </Pressable>
            <PrimaryButton
              loading={completeMutation.isPending}
              onPress={() => completeMutation.mutate(todo)}
              variant={todo.status === "DONE" ? "secondary" : "primary"}
            >
              {todo.status === "DONE" ? "Wieder oeffnen" : "Abhaken"}
            </PrimaryButton>
          </Card>
        ))
      ) : (
        <StateView title="Keine Todos" message="Lege dein erstes Todo an." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: {
    color: colors.muted,
    textDecorationLine: "line-through"
  },
  header: {
    gap: 10
  },
  todoPressable: {
    gap: 4,
    paddingVertical: 2
  },
  todoTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  }
});
