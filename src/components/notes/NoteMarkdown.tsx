import { useMemo } from "react";
import { Linking, Platform } from "react-native";
import { showAlert } from "../../store/alert.store";
import Markdown from "react-native-markdown-display";
import { fonts } from "../../theme/fonts";
import { Tokens } from "../../theme/palette";
import { useTokens } from "../../theme/useTokens";

const BODY_SIZE = 17;
const BODY_LINE = 24;
const RADIUS_SM = 12;
const RADIUS_XS = 6;
const SAFE_LINK = /^(https?:|mailto:)/i;
const MONO = Platform.select({ default: "monospace", ios: "Menlo" });

function openLink(url: string) {
  if (!SAFE_LINK.test(url)) return false;
  Linking.openURL(url).catch(() => showAlert("Link konnte nicht geöffnet werden", url));
  // The library must not open the link a second time.
  return false;
}

function heading(tokens: Tokens, size: number, lineHeight: number, family: string) {
  return { color: tokens.ink, fontFamily: family, fontSize: size, fontWeight: "normal" as const, lineHeight, marginTop: 8 };
}

/** Markdown styles of the notebook design: body-l text, h3 headings, tables on surface, code on sunken. */
function createStyles(tokens: Tokens) {
  const cell = { borderColor: tokens.line, paddingHorizontal: 10, paddingVertical: 8 };

  return {
    blockquote: { backgroundColor: tokens.surfaceSunken, borderColor: tokens.accent, borderLeftWidth: 3, borderRadius: RADIUS_XS, marginLeft: 0, paddingHorizontal: 12, paddingVertical: 4 },
    bullet_list_icon: { color: tokens.inkMuted, marginRight: 8 },
    code_block: { backgroundColor: tokens.surfaceSunken, borderColor: tokens.line, borderRadius: RADIUS_SM, borderWidth: 1, color: tokens.ink, fontFamily: MONO, fontSize: 14, lineHeight: 20, padding: 12 },
    code_inline: { backgroundColor: tokens.surfaceSunken, borderRadius: RADIUS_XS, borderWidth: 0, color: tokens.ink, fontFamily: fonts.semibold, fontSize: 15, paddingHorizontal: 6 },
    em: { fontStyle: "italic" as const },
    fence: { backgroundColor: tokens.surfaceSunken, borderColor: tokens.line, borderRadius: RADIUS_SM, borderWidth: 1, color: tokens.ink, fontFamily: MONO, fontSize: 14, lineHeight: 20, padding: 12 },
    heading1: heading(tokens, 22, 28, fonts.bold),
    heading2: heading(tokens, 20, 26, fonts.bold),
    heading3: heading(tokens, 18, 24, fonts.semibold),
    heading4: heading(tokens, BODY_SIZE, BODY_LINE, fonts.semibold),
    heading5: heading(tokens, BODY_SIZE, BODY_LINE, fonts.semibold),
    heading6: heading(tokens, BODY_SIZE, BODY_LINE, fonts.semibold),
    hr: { backgroundColor: tokens.line, height: 1 },
    image: { borderRadius: RADIUS_SM },
    link: { color: tokens.accentText, textDecorationLine: "underline" as const },
    ordered_list_icon: { color: tokens.inkMuted, marginRight: 8 },
    paragraph: { marginBottom: 0, marginTop: 0 },
    strong: { fontFamily: fonts.bold, fontWeight: "normal" as const },
    table: { backgroundColor: tokens.surface, borderColor: tokens.line, borderRadius: RADIUS_SM, borderWidth: 1, overflow: "hidden" as const },
    td: { ...cell, color: tokens.ink, flex: 1, fontSize: 14, lineHeight: 18 },
    text: { color: tokens.ink, fontFamily: fonts.regular, fontSize: BODY_SIZE, lineHeight: BODY_LINE },
    th: { ...cell, backgroundColor: tokens.surfaceSunken, flex: 1, fontFamily: fonts.semibold },
    tr: { borderBottomWidth: 1, borderColor: tokens.line, flexDirection: "row" as const }
  };
}

/** Renders a piece of markdown with the design tokens. Checklists are handled by `NoteBody`, not here. */
export function NoteMarkdown({ children }: { children: string }) {
  const tokens = useTokens();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <Markdown onLinkPress={openLink} style={styles}>
      {children}
    </Markdown>
  );
}
