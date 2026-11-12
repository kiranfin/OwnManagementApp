import { apiRequest } from "./client";
import { NewsArticle, NewsFeed, NewsFeedId } from "../types";

export const newsApi = {
  /** `url` is the api2u JSON url (`detailsUrl` of an item). */
  article: (token: string, url: string) => apiRequest<NewsArticle>(`/news/article?url=${encodeURIComponent(url)}`, { token }),
  feed: (token: string, feed: NewsFeedId) => apiRequest<NewsFeed>(`/news?feed=${feed}`, { token })
};
