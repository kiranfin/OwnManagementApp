import { useQuery } from "@tanstack/react-query";
import { newsApi } from "../api/news.api";
import { useAuthStore } from "../store/auth.store";
import { NewsFeedId } from "../types";

// The backend caches every feed for 15 minutes (tagesschau allows 60 requests per hour), the app keeps it for 10.
const STALE_MS = 10 * 60 * 1000;

export function useNewsFeed(feed: NewsFeedId) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => newsApi.feed(token ?? "", feed),
    queryKey: ["news", feed],
    staleTime: STALE_MS
  });
}

/** Full article. Articles hardly change, the backend keeps them for an hour. */
export function useNewsArticle(url: string) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId && url),
    queryFn: () => newsApi.article(token ?? "", url),
    queryKey: ["news", "article", url],
    // A 503 means the hourly limit is reached, retrying right away does not help.
    retry: 1,
    staleTime: 30 * 60 * 1000
  });
}
