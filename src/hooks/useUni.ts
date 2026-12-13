import { useQuery } from "@tanstack/react-query";
import { uniApi } from "../api/uni.api";
import { useAuthStore } from "../store/auth.store";

const FEEDS_STALE_MS = 60 * 1000;
const COURSES_STALE_MS = 5 * 60 * 1000;

function useUniAuth() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return { enabled: Boolean(token && userId), token: token ?? "", userId };
}

/** The saved calendar links with their sync state. An empty list means the Uni module is not set up. */
export function useUniFeeds() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.feeds(token), queryKey: ["uni", "feeds", userId], staleTime: FEEDS_STALE_MS });
}

export function useUniSettings() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.settings(token), queryKey: ["uni", "settings", userId] });
}

export function useUniCourses() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.courses(token), queryKey: ["uni", "courses", userId], staleTime: COURSES_STALE_MS });
}

/** ILIAS objects of the last weeks with their course or suggestion, for the assign screen. */
export function useUniLinks() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.links(token), queryKey: ["uni", "links", userId] });
}
