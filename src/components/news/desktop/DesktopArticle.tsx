import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useNewsArticle } from "../../../hooks/useNews";
import { NewsItem } from "../../../types";
import { openInAppBrowser } from "../../../utils/news";
import { Button } from "../../ui/Button";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { Text } from "../../ui/Text";
import { LinkHandlers } from "../ArticleBlocks";
import { NewsArticleContent } from "../NewsArticleContent";

type DesktopArticleProps = { item: NewsItem; onNext?: () => void; onPrevious?: () => void };

/**
 * The reading pane of News. Links inside an article open in the pane, with a way back. A headline without an article
 * (tagesschau has none for it) offers the website instead.
 */
export function DesktopArticle({ item, onNext, onPrevious }: DesktopArticleProps) {
  // The articles opened from inside the one of the list, the last one is on screen.
  const [trail, setTrail] = useState<string[]>([]);
  const url = trail[trail.length - 1] ?? item.detailsUrl;
  const article = useNewsArticle(url ?? "");
  const webUrl = article.data?.webUrl ?? (trail.length ? null : item.url);

  const links: LinkHandlers = {
    onArticle: (next) => setTrail((current) => [...current, next]),
    onWeb: (next) => void openInAppBrowser(next)
  };

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-1 px-5 pt-3">
        {trail.length ? (
          <Button icon={ArrowLeft} onPress={() => setTrail((current) => current.slice(0, -1))} size="sm" variant="ghost">
            Zurück
          </Button>
        ) : null}
        <View className="flex-1" />
        <IconButton accessibilityLabel="Vorige Meldung" disabled={!onPrevious} icon={ChevronLeft} onPress={onPrevious} size={18} tone="plain" />
        <IconButton accessibilityLabel="Nächste Meldung" disabled={!onNext} icon={ChevronRight} onPress={onNext} size={18} tone="plain" />
        <Button disabled={!webUrl} icon={ExternalLink} onPress={() => webUrl && void openInAppBrowser(webUrl)} size="sm" variant="ghost">
          Im Browser öffnen
        </Button>
      </View>
      <ScrollView className="flex-1" contentContainerClassName="items-center px-7 pb-8 pt-2" key={url ?? item.id}>
        <View className="w-full max-w-[720px] gap-4">
          {url ? (
            <NewsArticleContent
              article={article}
              browserUrl={webUrl}
              links={links}
              preview={trail.length ? undefined : { imageUrl: item.wideImageUrl ?? item.imageUrl, publishedAt: item.publishedAt, ressort: item.ressort, title: item.title, topline: item.topline }}
            />
          ) : (
            <>
              <Text variant="h2">{item.title}</Text>
              {item.summary ? <Text variant="body">{item.summary}</Text> : null}
              <Text tone="muted" variant="bodyS">
                Diese Meldung gibt es nur auf der Webseite.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
