import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { shoppingApi } from "../../api/shopping.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { StateView } from "../../components/ui/StateView";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";

export function ShoppingListsScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const lists = useQuery({ enabled: Boolean(token && userId), queryFn: () => shoppingApi.lists(token), queryKey: ["shopping-lists", userId] });
  const createMutation = useMutation({
    mutationFn: () => shoppingApi.createList(token, name),
    onSuccess: () => {
      setName("");
      queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    },
    onError: (error) => Alert.alert("Liste konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });

  if (lists.isLoading) return <StateView title="Listen werden geladen" type="loading" />;
  if (lists.isError) return <StateView message={lists.error.message} title="Listen konnten nicht geladen werden" type="error" />;

  return (
    <Screen>
      <Title>Listen</Title>
      <Card>
        <Field label="Neue Liste" onChangeText={setName} value={name} />
        <PrimaryButton disabled={!name.trim()} loading={createMutation.isPending} onPress={() => createMutation.mutate()}>
          Liste anlegen
        </PrimaryButton>
      </Card>
      {lists.data?.length ? lists.data.map((list) => (
        <Card key={list.id}>
          <Pressable onPress={() => navigation.navigate("ShoppingListDetail", { list })} style={styles.listButton}>
            <Text style={styles.listTitle}>{list.name}</Text>
            <Muted>{list.items.filter((item) => !item.checked).length} offen</Muted>
          </Pressable>
        </Card>
      )) : <StateView title="Keine Listen" message="Lege deine erste Einkaufsliste an." />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  listButton: {
    gap: 4
  },
  listTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  }
});
