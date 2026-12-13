import { Share as NativeShare, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { ArticleBlock, LinkHandlers } from "../../components/news/ArticleBlocks";
import { NewsImage } from "../../components/news/NewsImage";
import { NewsRow } from "../../components/news/NewsItems";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ExternalLink, Share } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useNewsArticle } from "../../hooks/useNews";
import { NewsItem, NewsRelated } from "../../types";
import { formatNewsAge, NewsArticleParams, openInAppBrowser, ressortLabel } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

type ArticleNavigation = {
  goBack(): void;
  push(route: string, params: { detailsUrl: string }): void;
};

/** "10. November 2026, 19:30 Uhr". */
function formatArticleDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}, ${formatClock(date)} Uhr`;
}

/** Related articles use the same row as the feed, they just have no summary. */
function relatedToItem(related: NewsRelated): NewsItem {
  return {
    breaking: false,
    detailsUrl: related.articleUrl,
    id: related.id,
    imageUrl: related.imageUrl,
    publishedAt: related.publishedAt,
    ressort: null,
    summary: null,
    title: related.title,
    topline: related.topline,
    url: related.webUrl ?? related.articleUrl,
    wideImageUrl: null
  };
}

/** One tagesschau article with image, text blocks and related headlines. */
export function NewsArticleScreen({ navigation, route }: { navigation?: ArticleNavigation; route: { params: NewsArticleParams } }) {
  const { detailsUrl, preview, webUrl } = route.params;
  const article = useNewsArticle(detailsUrl);
  const data = article.data;

  const head = data ?? preview ?? null;
  const browserUrl = data?.webUrl ?? webUrl ?? null;
  const age = formatNewsAge(head?.publishedAt ?? null);
  const date = formatArticleDate(head?.publishedAt ?? null);

  const links: LinkHandlers = {
    // push, not navigate: every linked article gets its own screen, back goes to the one before.
    onArticle: (url) => navigation?.push("NewsArticle", { detailsUrl: url }),
    onWeb: (url) => void openInAppBrowser(url)
  };

  const share = () => {
    if (!browserUrl) return;
    void NativeShare.share({ message: head?.title ? `${head.title}\n${browserUrl}` : browserUrl, url: browserUrl });
  };

  return (
    <Screen>
      <ScreenHeader
        actions={
          <>
            <IconButton accessibilityLabel="Teilen" disabled={!browserUrl} icon={Share} onPress={share} />
            <IconButton accessibilityLabel="Auf tagesschau.de öffnen" disabled={!browserUrl} icon={ExternalLink} onPress={() => browserUrl && void openInAppBrowser(browserUrl)} />
          </>
        }
        onBack={() => navigation?.goBack()}
        subtitle={age ? `tagesschau, ${age}` : "tagesschau"}
        title={ressortLabel(head?.ressort ?? null) ?? "News"}
      />

      {head?.imageUrl ? (
        <View className="gap-1.5">
          <NewsImage iconSize={32} style={{ aspectRatio: 16 / 9, borderRadius: 16, width: "100%" }} uri={head.imageUrl} />
          {data?.imageCopyright ? (
            <Text tone="muted" variant="caption">{`Bild: ${data.imageCopyright}`}</Text>
          ) : null}
        </View>
      ) : null}

      {head ? (
        <View className="gap-1">
          {head.topline ? (
            <Text tone="accent" variant="label">
              {head.topline}
            </Text>
          ) : null}
          <Text variant="h2">{head.title}</Text>
          {date ? (
            <Text tone="muted" variant="bodyS">
              {date}
            </Text>
          ) : null}
        </View>
      ) : null}

      {article.isLoading ? (
        <SkeletonRows count={3} />
      ) : article.isError || !data ? (
        <Card className="items-center">
          <Text variant="h5">Artikel konnte nicht geladen werden</Text>
          <Text className="text-center" tone="muted" variant="body">
            {article.error?.message ?? "Die tagesschau hat gerade nicht geantwortet."}
          </Text>
          {browserUrl ? (
            <Button onPress={() => void openInAppBrowser(browserUrl)} variant="secondary">
              Auf tagesschau.de lesen
            </Button>
          ) : null}
        </Card>
      ) : (
        <>
          <View className="gap-4">
            {data.blocks.map((block, index) => (
              <ArticleBlock block={block} key={index} links={links} />
            ))}
          </View>

          {data.related.length ? (
            <View className="gap-2">
              <SectionTitle>Mehr zum Thema</SectionTitle>
              <ListGroup>
                {data.related.map((related) => (
                  <NewsRow item={relatedToItem(related)} key={related.id} meta={formatNewsAge(related.publishedAt)} onPress={() => links.onArticle(related.articleUrl)} />
                ))}
              </ListGroup>
            </View>
          ) : null}

          <Button onPress={() => void openInAppBrowser(data.webUrl)} variant="secondary">
            Auf tagesschau.de lesen
          </Button>

          <Text className="mx-1" tone="muted" variant="caption">
            {data.hasMedia ? "Quelle: tagesschau.de, Videos und Audios gibt es auf der Webseite" : "Quelle: tagesschau.de"}
          </Text>
        </>
      )}
    </Screen>
  );
}
