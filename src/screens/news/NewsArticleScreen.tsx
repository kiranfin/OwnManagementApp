import { ActivityIndicator, Pressable, ScrollView, Share as NativeShare, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { NewsImage } from "../../components/news/NewsImage";
import { NewsRow } from "../../components/news/NewsItems";
import { Card } from "../../components/ui/Card";
import { IconButton } from "../../components/ui/IconButton";
import { AlertCircle, ExternalLink, Info, Quote, Share } from "../../components/ui/icons";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SectionTitle } from "../../components/ui/Typography";
import { useNewsArticle } from "../../hooks/useNews";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { NewsBlock, NewsItem, NewsRelated, NewsSpan } from "../../types";
import { formatNewsAge, NewsArticleParams, openNewsArticle, ressortLabel } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

type LinkHandlers = {
  onArticle: (url: string) => void;
  onWeb: (url: string) => void;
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

function Spans({ links, spans }: { links: LinkHandlers; spans: NewsSpan[] }) {
  const colors = useThemeColors();

  return (
    <>
      {spans.map((span, index) => {
        const articleUrl = span.articleUrl;
        const webUrl = span.webUrl;
        const onPress = articleUrl ? () => links.onArticle(articleUrl) : webUrl ? () => links.onWeb(webUrl) : undefined;
        return (
          <Text
            accessibilityRole={onPress ? "link" : undefined}
            key={index}
            onPress={onPress}
            style={[
              span.bold && { color: colors.text, fontWeight: "700" },
              span.italic && styles.italic,
              onPress && { color: colors.accentText, fontWeight: "600" }
            ]}
          >
            {span.text}
          </Text>
        );
      })}
    </>
  );
}

function ArticleBlock({ block, links }: { block: NewsBlock; links: LinkHandlers }) {
  const colors = useThemeColors();

  switch (block.type) {
    case "paragraph":
      return (
        <Text style={block.lead ? [styles.lead, { color: colors.text }] : [styles.paragraph, { color: colors.textSoft }]}>
          <Spans links={links} spans={block.spans} />
        </Text>
      );
    case "heading":
      return <Text style={[styles.heading, { color: colors.text }]}>{block.text}</Text>;
    case "quote":
      return (
        <View style={[styles.quote, { backgroundColor: colors.accentSoft }]}>
          <Quote color={colors.accentText} size={20} />
          <Text style={[styles.quoteText, { color: colors.text }]}>{block.text}</Text>
          {block.author ? <Text style={[styles.quoteAuthor, { color: colors.muted }]}>{block.author}</Text> : null}
        </View>
      );
    case "image":
      return (
        <View style={styles.figure}>
          <NewsImage iconSize={28} style={styles.inlineImage} uri={block.url} />
          {block.caption || block.copyright ? (
            <Text style={[styles.caption, { color: colors.textSoft }]}>
              {block.caption ?? ""}
              {block.copyright ? <Text style={{ color: colors.muted }}>{`${block.caption ? " " : ""}Bild: ${block.copyright}`}</Text> : null}
            </Text>
          ) : null}
        </View>
      );
    case "teaser": {
      const articleUrl = block.articleUrl;
      const webUrl = block.webUrl;
      const onPress = articleUrl ? () => links.onArticle(articleUrl) : webUrl ? () => links.onWeb(webUrl) : undefined;
      return (
        <Pressable
          accessibilityRole="link"
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => [styles.teaser, { backgroundColor: colors.card, borderColor: colors.border }, pressed && styles.pressed]}
        >
          <View style={styles.teaserText}>
            {block.topline ? <Text style={[styles.topline, { color: colors.accentText }]}>{block.topline}</Text> : null}
            <Text style={[styles.teaserTitle, { color: colors.text }]}>{block.title}</Text>
            {block.text ? (
              <Text numberOfLines={2} style={[styles.teaserBody, { color: colors.muted }]}>
                {block.text}
              </Text>
            ) : null}
          </View>
          {block.imageUrl ? <NewsImage style={styles.teaserImage} uri={block.imageUrl} /> : null}
        </Pressable>
      );
    }
    case "info":
      return (
        <View style={[styles.info, { backgroundColor: colors.input }]}>
          <View style={styles.infoTitleRow}>
            <Info color={colors.accentText} size={18} />
            <Text style={[styles.infoTitle, { color: colors.text }]}>{block.title}</Text>
          </View>
          <Text style={[styles.infoText, { color: colors.textSoft }]}>
            <Spans links={links} spans={block.spans} />
          </Text>
        </View>
      );
  }
}

export function NewsArticleScreen({ navigation, route }: { navigation?: any; route: { params: NewsArticleParams } }) {
  const colors = useThemeColors();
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
    onWeb: (url) => void openNewsArticle(url)
  };

  const share = () => {
    if (!browserUrl) return;
    void NativeShare.share({ message: head?.title ? `${head.title}\n${browserUrl}` : browserUrl, url: browserUrl });
  };

  return (
    <Screen scroll={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          actions={
            <>
              <IconButton accessibilityLabel="Teilen" disabled={!browserUrl} icon={Share} onPress={share} />
              <IconButton
                accessibilityLabel="Auf tagesschau.de öffnen"
                disabled={!browserUrl}
                icon={ExternalLink}
                onPress={() => browserUrl && void openNewsArticle(browserUrl)}
              />
            </>
          }
          onBack={() => navigation?.goBack()}
          subtitle={age ? `tagesschau · ${age}` : "tagesschau"}
          title={ressortLabel(head?.ressort ?? null) ?? "News"}
        />

        {head?.imageUrl ? (
          <View style={styles.figure}>
            <NewsImage iconSize={32} style={styles.heroImage} uri={head.imageUrl} />
            {data?.imageCopyright ? <Text style={[styles.copyright, { color: colors.muted }]}>{`Bild: ${data.imageCopyright}`}</Text> : null}
          </View>
        ) : null}

        {head ? (
          <View style={styles.titleBlock}>
            {head.topline ? <Text style={[styles.toplineLarge, { color: colors.accentText }]}>{head.topline}</Text> : null}
            <Text style={[styles.title, { color: colors.text }]}>{head.title}</Text>
            {date ? <Text style={[styles.date, { color: colors.muted }]}>{date}</Text> : null}
          </View>
        ) : null}

        {article.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accentText} size="large" />
          </View>
        ) : article.isError || !data ? (
          <Card style={styles.errorCard}>
            <View style={[styles.errorBadge, { backgroundColor: colors.dangerSoft }]}>
              <AlertCircle color={colors.dangerText} size={24} />
            </View>
            <Text style={[styles.errorTitle, { color: colors.text }]}>Artikel konnte nicht geladen werden</Text>
            <Text style={[styles.errorText, { color: colors.muted }]}>
              {article.error?.message ?? "Die tagesschau hat gerade nicht geantwortet."}
            </Text>
            {browserUrl ? (
              <PrimaryButton onPress={() => void openNewsArticle(browserUrl)} style={styles.errorButton} variant="secondary">
                Auf tagesschau.de lesen
              </PrimaryButton>
            ) : null}
          </Card>
        ) : (
          <>
            <View style={styles.blocks}>
              {data.blocks.map((block, index) => (
                <ArticleBlock block={block} key={index} links={links} />
              ))}
            </View>

            {data.related.length ? (
              <View style={styles.section}>
                <SectionTitle>Mehr zum Thema</SectionTitle>
                <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {data.related.map((related, index) => (
                    <NewsRow
                      first={index === 0}
                      item={relatedToItem(related)}
                      key={related.id}
                      meta={formatNewsAge(related.publishedAt)}
                      onPress={() => links.onArticle(related.articleUrl)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <PrimaryButton onPress={() => void openNewsArticle(data.webUrl)} variant="secondary">
              Auf tagesschau.de lesen
            </PrimaryButton>

            <Text style={[styles.footer, { color: colors.muted }]}>
              {data.hasMedia ? "Quelle: tagesschau.de · Videos und Audios gibt es auf der Webseite" : "Quelle: tagesschau.de"}
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  blocks: {
    gap: 14
  },
  caption: {
    ...typography.meta,
    marginHorizontal: 4
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 116
  },
  copyright: {
    fontSize: 12,
    fontWeight: "500",
    marginHorizontal: 4
  },
  date: {
    ...typography.meta
  },
  errorBadge: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 56,
    justifyContent: "center",
    width: 56
  },
  errorButton: {
    alignSelf: "stretch",
    marginTop: spacing.sm
  },
  errorCard: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl
  },
  errorText: {
    ...typography.meta,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center"
  },
  errorTitle: {
    ...typography.section,
    textAlign: "center"
  },
  figure: {
    gap: 6
  },
  footer: {
    fontSize: 12,
    fontWeight: "500",
    marginHorizontal: 4
  },
  heading: {
    ...typography.section,
    marginTop: 6
  },
  heroImage: {
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
    width: "100%"
  },
  info: {
    borderRadius: radius.md,
    gap: spacing.sm,
    padding: 14
  },
  infoText: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 21
  },
  infoTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20
  },
  infoTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  inlineImage: {
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    width: "100%"
  },
  italic: {
    fontStyle: "italic"
  },
  lead: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 14
  },
  loading: {
    alignItems: "center",
    paddingVertical: 48
  },
  paragraph: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 23
  },
  pressed: {
    opacity: 0.7
  },
  quote: {
    borderRadius: radius.md,
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14
  },
  quoteAuthor: {
    ...typography.meta
  },
  quoteText: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 23
  },
  section: {
    gap: spacing.sm
  },
  teaser: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  teaserBody: {
    ...typography.meta
  },
  teaserImage: {
    borderRadius: radius.sm,
    height: 56,
    width: 56
  },
  teaserText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  teaserTitle: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20
  },
  title: {
    ...typography.display
  },
  titleBlock: {
    gap: 6
  },
  topline: {
    fontSize: 12,
    fontWeight: "600"
  },
  toplineLarge: {
    fontSize: 13,
    fontWeight: "600"
  }
});
