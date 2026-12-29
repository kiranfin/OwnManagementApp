import { Linking, Platform } from "react-native";
import { NewsFeedId, NewsItem } from "../types";

/** Params of the NewsStories screen. The items come from the cached feed, so only the position is passed. */
export type NewsStoriesParams = {
  feed: NewsFeedId;
  startId: string;
};

/** Params of the NewsArticle screen. The preview fields fill the header while the article loads. */
export type NewsArticleParams = {
  detailsUrl: string;
  /** Browser fallback. Unknown for links inside an article, the article itself then provides it. */
  webUrl?: string | null;
  preview?: { imageUrl: string | null; publishedAt: string | null; ressort: string | null; title: string; topline: string | null };
};

export const NEWS_FEEDS: { id: NewsFeedId; label: string }[] = [
  { id: "top", label: "Top" },
  { id: "inland", label: "Inland" },
  { id: "ausland", label: "Ausland" },
  { id: "wirtschaft", label: "Wirtschaft" },
  { id: "sport", label: "Sport" },
  { id: "wissen", label: "Wissen" },
  { id: "region", label: "Baden-Württemberg" }
];

const RESSORT_LABELS: Record<string, string> = {
  ausland: "Ausland",
  inland: "Inland",
  investigativ: "Investigativ",
  sport: "Sport",
  wirtschaft: "Wirtschaft",
  wissen: "Wissen"
};

/**
 * The items that become stories. Eilmeldungen have their own red card in the top feed, so they are left out here.
 * The row and the story screen both call this, so the index of a card is the index in the story.
 */
export function storyItems(feed: NewsFeedId, items: NewsItem[]) {
  return feed === "top" ? items.filter((item) => !item.breaking) : items;
}

/** Biggest image a story has. It is shown portrait, so the square one is cropped and sharper than the 16:9 one. */
export function storyImage(item: NewsItem) {
  return item.storyImageUrl ?? item.wideImageUrl ?? item.imageUrl;
}

export function newsFeedLabel(feed: NewsFeedId) {
  return NEWS_FEEDS.find((item) => item.id === feed)?.label ?? "News";
}

export function ressortLabel(ressort: string | null) {
  if (!ressort) return null;
  return RESSORT_LABELS[ressort] ?? null;
}

/** "gerade eben", "vor 12 Min", "vor 3 Std", "gestern", then the date. */
export function formatNewsAge(value: string | null, now = new Date()) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "gerade eben";
  if (minutes < 60) return `vor ${minutes} Min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `vor ${hours} Std`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "gestern";

  return date.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

/** Opens a headline: in the article screen when tagesschau has the article as JSON, otherwise in the browser. */
export function openNewsItem(navigation: { navigate: (screen: string, params: NewsArticleParams) => void } | undefined, item: NewsItem) {
  if (item.detailsUrl && navigation) {
    navigation.navigate("NewsArticle", {
      detailsUrl: item.detailsUrl,
      preview: {
        imageUrl: item.wideImageUrl ?? item.imageUrl,
        publishedAt: item.publishedAt,
        ressort: item.ressort,
        title: item.title,
        topline: item.topline
      },
      webUrl: item.url
    });
    return;
  }

  void openInAppBrowser(item.url);
}

/**
 * Opens a page (news article, ILIAS) in the in-app browser. expo-web-browser is a native module, so a dev build made
 * before it was added does not have it. Then the page opens in the normal browser instead. The web build has no in-app
 * browser, its popup would be blocked in the Windows app.
 */
export async function openInAppBrowser(url: string) {
  if (Platform.OS === "web") return Linking.openURL(url);

  try {
    // Required lazily: a static import would crash the whole app on builds without the native module.
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy on purpose, see above
    const WebBrowser = require("expo-web-browser") as typeof import("expo-web-browser");
    await WebBrowser.openBrowserAsync(url, {
      dismissButtonStyle: "done",
      enableBarCollapsing: true,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET
    });
  } catch {
    await Linking.openURL(url);
  }
}
