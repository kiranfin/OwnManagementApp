import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";
import { shoppingApi } from "../../api/shopping.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { ShoppingItem, ShoppingList } from "../../types";

export function ShoppingListDetailScreen({ route }: { route: { params: { list: ShoppingList } } }) {
  const list = route.params.list;
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const addMutation = useMutation({
    mutationFn: () => shoppingApi.createItem(token, list.id, { name, quantity: quantity || undefined }),
    onSuccess: () => {
      setName("");
      setQuantity("");
      queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    },
    onError: (error) => Alert.alert("Item konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });
  const checkMutation = useMutation({
    mutationFn: (item: ShoppingItem) => (item.checked ? shoppingApi.uncheckItem(token, item.id) : shoppingApi.checkItem(token, item.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shopping-lists"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  return (
    <Screen>
      <Title>{list.name}</Title>
      <Card>
        <Field label="Item" onChangeText={setName} value={name} />
        <Field label="Menge" onChangeText={setQuantity} value={quantity} />
        <PrimaryButton disabled={!name.trim()} loading={addMutation.isPending} onPress={() => addMutation.mutate()}>
          Hinzufuegen
        </PrimaryButton>
      </Card>
      {list.items.map((item) => (
        <Card key={item.id}>
          <Text style={[styles.itemTitle, item.checked && styles.checked]}>{item.name}</Text>
          <Muted>{item.quantity ?? "Keine Menge"}</Muted>
          <PrimaryButton variant="secondary" loading={checkMutation.isPending} onPress={() => checkMutation.mutate(item)}>
            {item.checked ? "Wieder offen" : "Abhaken"}
          </PrimaryButton>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  checked: {
    color: colors.muted,
    textDecorationLine: "line-through"
  },
  itemTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  }
});
