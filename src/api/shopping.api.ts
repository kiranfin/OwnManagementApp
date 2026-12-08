import { apiRequest } from "./client";
import { ShoppingItem, ShoppingList } from "../types";

export type ShoppingItemInput = {
  checked?: boolean;
  marked?: boolean;
  name: string;
  note?: string;
  quantity?: string;
};

export type ShoppingItemPatch = {
  checked?: boolean;
  marked?: boolean;
  name?: string;
  note?: string | null;
  quantity?: string | null;
  /** Moves the item to another market. */
  shoppingListId?: string;
};

export type ShoppingListPatch = {
  color?: string;
  name?: string;
  /** Switches between private and shared. Only the creator may make a shared market private. */
  shared?: boolean;
};

export const shoppingApi = {
  lists: (token: string) => apiRequest<ShoppingList[]>("/shopping-lists", { token }),
  createList: (token: string, input: { color?: string; name: string; shared?: boolean }) =>
    apiRequest<ShoppingList>("/shopping-lists", { body: input, method: "POST", token }),
  updateList: (token: string, id: string, patch: ShoppingListPatch) =>
    apiRequest<ShoppingList>(`/shopping-lists/${id}`, { body: patch, method: "PATCH", token }),
  reorderLists: (token: string, ids: string[]) =>
    apiRequest<ShoppingList[]>("/shopping-lists/order", { body: { ids }, method: "PUT", token }),
  removeList: (token: string, id: string) => apiRequest<{ success: true }>(`/shopping-lists/${id}`, { method: "DELETE", token }),
  /** Empties a market, or only deletes its checked items. */
  clearList: (token: string, id: string, onlyChecked: boolean) =>
    apiRequest<{ deleted: number }>(`/shopping-lists/${id}/items${onlyChecked ? "?checked=true" : ""}`, { method: "DELETE", token }),
  restoreItems: (token: string, id: string, items: ShoppingItemInput[]) =>
    apiRequest<ShoppingList>(`/shopping-lists/${id}/items/restore`, { body: { items }, method: "POST", token }),
  createItem: (token: string, listId: string, input: ShoppingItemInput) =>
    apiRequest<ShoppingItem>(`/shopping-lists/${listId}/items`, { body: input, method: "POST", token }),
  updateItem: (token: string, id: string, patch: ShoppingItemPatch) =>
    apiRequest<ShoppingItem>(`/shopping-items/${id}`, { body: patch, method: "PATCH", token }),
  removeItem: (token: string, id: string) => apiRequest<{ success: true }>(`/shopping-items/${id}`, { method: "DELETE", token })
};
