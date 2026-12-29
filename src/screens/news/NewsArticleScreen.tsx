import { Share as NativeShare } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { LinkHandlers } from "../../components/news/ArticleBlocks";
import { NewsArticleContent } from "../../components/news/NewsArticleContent";
import { ExternalLink, Share } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { useNewsArticle } from "../../hooks/useNews";
import { formatNewsAge, NewsArticleParams, openInAppBrowser, ressortLabel } from "../../utils/news";

type ArticleNavigation = {
  goBack(): void;
  push(route: string, params: { detailsUrl: string }): void;
};

/** One tagesschau article with image, text blocks and related headlines. */
export function NewsArticleScreen({ navigation, route }: { navigation?: ArticleNavigation; route: { params: NewsArticleParams } }) {
  const { detailsUrl, preview, webUrl } = route.params;
  const article = useNewsArticle(detailsUrl);
  const data = article.data;

  const head = data ?? preview ?? null;
  const browserUrl = data?.webUrl ?? webUrl ?? null;
  const age = formatNewsAge(head?.publishedAt ?? null);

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

      <NewsArticleContent article={article} browserUrl={browserUrl} links={links} preview={preview} />
    </Screen>
  );
}
