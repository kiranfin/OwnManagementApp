import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { householdApi } from "../../api/household.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { StateView } from "../../components/ui/StateView";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { HouseholdTask } from "../../types";

export function HouseholdScreen() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const tasks = useQuery({ queryFn: () => householdApi.list(token), queryKey: ["household"] });
  const createMutation = useMutation({
    mutationFn: () => householdApi.create(token, { recurrenceType: "WEEKLY", title }),
    onSuccess: () => {
      setTitle("");
      queryClient.invalidateQueries({ queryKey: ["household"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    },
    onError: (error) => Alert.alert("Aufgabe konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });
  const completeMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["household"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError) return <StateView message={tasks.error.message} title="Haushalt konnte nicht geladen werden" type="error" />;

  return (
    <Screen>
      <Title>Haushalt</Title>
      <Card>
        <Field label="Neue Aufgabe" onChangeText={setTitle} value={title} />
        <PrimaryButton disabled={!title.trim()} loading={createMutation.isPending} onPress={() => createMutation.mutate()}>
          Woechentliche Aufgabe anlegen
        </PrimaryButton>
      </Card>
      {tasks.data?.length ? (
        tasks.data.map((task) => (
          <Card key={task.id}>
            <Text style={styles.title}>{task.title}</Text>
            <Muted>{task.recurrenceType}{task.nextDueAt ? ` · naechster Termin ${new Date(task.nextDueAt).toLocaleDateString()}` : ""}</Muted>
            <PrimaryButton loading={completeMutation.isPending} onPress={() => completeMutation.mutate(task)}>
              Erledigt
            </PrimaryButton>
          </Card>
        ))
      ) : (
        <StateView title="Keine Haushaltsaufgaben" message="Lege eine wiederkehrende Aufgabe an." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  }
});
