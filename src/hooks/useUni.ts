import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { uniApi } from "../api/uni.api";
import { useAuthStore } from "../store/auth.store";
import { UniColor } from "../types";
import { weekRange } from "../utils/uni";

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

/** The color of every course by id, for the calendar chips of exams. Empty until the courses are loaded. */
export function useCourseColors(): ReadonlyMap<string, UniColor> {
  const { data } = useUniCourses();

  return useMemo(() => new Map((data ?? []).map((course) => [course.id, course.color])), [data]);
}

/** ILIAS objects of the last weeks with their course or suggestion, for the assign screen. */
export function useUniLinks() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.links(token), queryKey: ["uni", "links", userId] });
}

const EVENTS_STALE_MS = 5 * 60 * 1000;

/**
 * The dates of one week (Monday 00:00 to the next Monday). The answer also carries the ILIAS dates that look like an
 * exam, whatever week was asked for. Weeks the user already visited stay in the cache.
 */
export function useUniEvents(weekStart: Date) {
  const { enabled, token, userId } = useUniAuth();
  const { from, to } = weekRange(weekStart);

  // A new week keeps the last one on screen (faded) until it arrived, instead of an empty week for a moment.
  return useQuery({ enabled, placeholderData: keepPreviousData, queryFn: () => uniApi.events(token, from, to), queryKey: ["uni", "events", userId, from], staleTime: EVENTS_STALE_MS });
}

const TODAY_STALE_MS = 60 * 1000;

/** What the Heute widget shows, in one call. */
export function useUniToday() {
  const { enabled, token, userId } = useUniAuth();

  return useQuery({ enabled, queryFn: () => uniApi.today(token), queryKey: ["uni", "today", userId], staleTime: TODAY_STALE_MS });
}
