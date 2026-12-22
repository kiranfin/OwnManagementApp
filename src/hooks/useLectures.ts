import { useQuery } from "@tanstack/react-query";
import { lecturesApi } from "../api/lectures.api";
import { useAuthStore } from "../store/auth.store";

export const lecturesKey = (userId: string | undefined) => ["lectures", "view", userId] as const;
export const lectureDatesKey = (userId: string | undefined, subjectId: string) => ["lectures", "dates", userId, subjectId] as const;

function useLecturesAuth() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return { enabled: Boolean(token && userId), token: token ?? "", userId };
}

/** The whole module as the backend has it stored. Asking Study for news is `useLecturesSync`. */
export function useLectures() {
  const { enabled, token, userId } = useLecturesAuth();

  return useQuery({ enabled, queryFn: () => lecturesApi.view(token), queryKey: lecturesKey(userId) });
}

/** The lecture dates of the course of a subject. */
export function useLectureDates(subjectId: string) {
  const { enabled, token, userId } = useLecturesAuth();

  return useQuery({ enabled, queryFn: () => lecturesApi.dates(token, subjectId), queryKey: lectureDatesKey(userId, subjectId) });
}
