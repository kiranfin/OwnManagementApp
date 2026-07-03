import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";
import { Todo } from "../../types";

export function EditTodoScreen({ navigation, route }: { navigation: any; route: { params: { todo: Todo } } }) {
  const todo = route.params.todo;
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(todo.title);
  const [description, setDescription] = useState(todo.description ?? "");
  const mutation = useMutation({
    mutationFn: () => todosApi.update(token, todo.id, { description, title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      navigation.goBack();
    },
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler")
  });

  return (
    <Screen>
      <Field label="Titel" onChangeText={setTitle} value={title} />
      <Field label="Beschreibung" multiline onChangeText={setDescription} value={description} />
      <PrimaryButton loading={mutation.isPending} onPress={() => mutation.mutate()}>
        Aenderungen speichern
      </PrimaryButton>
    </Screen>
  );
}
