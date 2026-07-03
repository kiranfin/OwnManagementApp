import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";

export function CreateTodoScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const mutation = useMutation({
    mutationFn: () => todosApi.create(token, { description: description || undefined, priorityLane: "SIDE", title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      navigation.goBack();
    },
    onError: (error) => Alert.alert("Todo konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });

  return (
    <Screen>
      <Field label="Titel" onChangeText={setTitle} value={title} />
      <Field label="Beschreibung" multiline onChangeText={setDescription} value={description} />
      <PrimaryButton loading={mutation.isPending} onPress={() => mutation.mutate()}>
        Speichern
      </PrimaryButton>
    </Screen>
  );
}
