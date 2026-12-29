import { useHouseholdTasks } from "../hooks/useHouseholdTasks";
import { useLectures } from "../hooks/useLectures";
import { useShoppingLists } from "../hooks/useShopping";
import { useTodos } from "../hooks/useTodos";
import { useAuthStore } from "../store/auth.store";
import { sidebarCounts } from "./counts";

/** The sidebar numbers, from the same queries the pages use. */
export function useSidebarCounts() {
  const userId = useAuthStore((state) => state.user?.id);
  const todos = useTodos().data;
  const tasks = useHouseholdTasks().data;
  const lists = useShoppingLists().data;
  const lectures = useLectures().data;

  return sidebarCounts({ lectures, lists, tasks, todos, userId });
}
