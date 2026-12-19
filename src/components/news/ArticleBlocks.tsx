import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { NewsBlock, NewsSpan } from "../../types";
import { Info, Quote } from "../ui/icons";
import { Text } from "../ui/Text";
import { NewsImage } from "./NewsImage";
import { PressableScale } from "../ui/PressableScale";

export type LinkHandlers = {
  onArticle: (url: string) => void;
  onWeb: (url: string) => void;
};

function linkPress(links: LinkHandlers, articleUrl?: string | null, webUrl?: string | null) {
  if (articleUrl) return () => links.onArticle(articleUrl);
  if (webUrl) return () => links.onWeb(webUrl);
  return undefined;
}

function Spans({ links, spans }: { links: LinkHandlers; spans: NewsSpan[] }) {
  return (
    <>
      {spans.map((span, index) => {
        const onPress = linkPress(links, span.articleUrl, span.webUrl);
        const classes = [span.bold ? "font-bold text-ink" : "", span.italic ? "italic" : "", onPress ? "font-semibold text-accent-text" : ""].join(" ");
        return (
          <Text accessibilityRole={onPress ? "link" : undefined} className={classes} key={index} onPress={onPress}>
            {span.text}
          </Text>
        );
      })}
    </>
  );
}

/** One block of a tagesschau article: paragraph, heading, quote, image, teaser or info box. */
export function ArticleBlock({ block, links }: { block: NewsBlock; links: LinkHandlers }) {
  const tokens = useTokens();

  switch (block.type) {
    case "paragraph":
      return (
        <Text tone={block.lead ? "ink" : "soft"} variant={block.lead ? "h6" : "bodyL"}>
          <Spans links={links} spans={block.spans} />
        </Text>
      );
    case "heading":
      return (
        <Text className="mt-2" variant="h4">
          {block.text}
        </Text>
      );
    case "quote":
      return (
        <View className="gap-2 rounded-md bg-accent-soft p-4">
          <Quote color={tokens.accentText} size={20} />
          <Text className="italic" variant="bodyL">
            {block.text}
          </Text>
          {block.author ? (
            <Text tone="muted" variant="bodyS">
              {block.author}
            </Text>
          ) : null}
        </View>
      );
    case "image":
      return (
        <View className="gap-1.5">
          <NewsImage iconSize={28} style={{ aspectRatio: 16 / 9, borderRadius: 16, width: "100%" }} uri={block.url} />
          {block.caption || block.copyright ? (
            <Text tone="soft" variant="caption">
              {block.caption ?? ""}
              {block.copyright ? <Text tone="muted" variant="caption">{`${block.caption ? " " : ""}Bild: ${block.copyright}`}</Text> : null}
            </Text>
          ) : null}
        </View>
      );
    case "teaser": {
      const onPress = linkPress(links, block.articleUrl, block.webUrl);
      return (
        <PressableScale accessibilityRole="link" className="flex-row items-start gap-3 rounded-md border border-line bg-surface p-3" disabled={!onPress} onPress={onPress}>
          <View className="min-w-0 flex-1 gap-0.5">
            {block.topline ? (
              <Text tone="accent" variant="caption">
                {block.topline}
              </Text>
            ) : null}
            <Text variant="label">{block.title}</Text>
            {block.text ? (
              <Text numberOfLines={2} tone="muted" variant="bodyS">
                {block.text}
              </Text>
            ) : null}
          </View>
          {block.imageUrl ? <NewsImage style={{ borderRadius: 12, height: 64, width: 64 }} uri={block.imageUrl} /> : null}
        </PressableScale>
      );
    }
    case "info":
      return (
        <View className="gap-2 rounded-md bg-surface-sunken p-4">
          <View className="flex-row items-center gap-2">
            <Info color={tokens.accentText} size={18} />
            <Text variant="h6">{block.title}</Text>
          </View>
          <Text tone="soft" variant="body">
            <Spans links={links} spans={block.spans} />
          </Text>
        </View>
      );
  }
}
