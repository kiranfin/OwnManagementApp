import { apiRequest } from "./client";
import { ShoppingItem, ShoppingList } from "../types";

export const shoppingApi = {
  lists: (token: string) => apiRequest<ShoppingList[]>("/shopping-lists", { token }),
  createList: (token: string, name: string) =>
    apiRequest<ShoppingList>("/shopping-lists", { body: { name }, method: "POST", token }),
  createItem: (token: string, listId: string, input: { name: string; quantity?: string }) =>
    apiRequest<ShoppingItem>(`/shopping-lists/${listId}/items`, { body: input, method: "POST", token }),
  checkItem: (token: string, id: string) => apiRequest<ShoppingItem>(`/shopping-items/${id}/check`, { method: "PATCH", token }),
  uncheckItem: (token: string, id: string) =>
    apiRequest<ShoppingItem>(`/shopping-items/${id}/uncheck`, { method: "PATCH", token }),
  removeList: (token: string, id: string) => apiRequest<{ success: true }>(`/shopping-lists/${id}`, { method: "DELETE", token })
};
