import { useQuery } from "@tanstack/react-query";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";

export function useTodos() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => todosApi.list(token ?? ""),
    queryKey: ["todos", userId]
  });
}
