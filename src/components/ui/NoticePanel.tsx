import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Button } from "./Button";
import { IconComponent } from "./icons";
import { Text } from "./Text";

type NoticeTone = "neutral" | "amber" | "green";

type NoticePanelProps = {
  /** Label of the one action (usually "Erneut versuchen"). Needs `onAction`. */
  actionLabel?: string;
  icon: IconComponent;
  message: string;
  onAction?: () => void;
  title: string;
  /**
   * Neutral is a dashed outline on paper: something could not be loaded. A tag tone fills the panel in the module's
   * color: a calm "nothing right now" (no war, no matches left).
   */
  tone?: NoticeTone;
};

const PANEL: Record<NoticeTone, string> = {
  amber: "bg-tag-amber",
  green: "bg-tag-green",
  neutral: "border border-dashed border-line-strong"
};

const TEXT: Record<NoticeTone, string> = {
  amber: "text-tag-amber-text",
  green: "text-tag-green-text",
  neutral: ""
};

/**
 * Inline notice in place of a module's main block (radius 24, centered): icon, title, text and at most one action.
 * Unlike `StateView` it keeps the rest of the screen (profile, filters) visible around it.
 */
export function NoticePanel({ actionLabel, icon: Icon, message, onAction, title, tone = "neutral" }: NoticePanelProps) {
  const tokens = useTokens();
  const iconColor = tone === "amber" ? tokens.tagAmberText : tone === "green" ? tokens.tagGreenText : tokens.inkMuted;

  return (
    <View className={`items-center gap-2 rounded-lg px-5 py-7 ${PANEL[tone]}`}>
      <Icon color={iconColor} size={30} />
      <Text className={`mt-1 text-center ${TEXT[tone]}`} variant="h5">
        {title}
      </Text>
      <Text className={`max-w-xs text-center ${TEXT[tone]}`} tone={tone === "neutral" ? "soft" : undefined} variant="bodyS">
        {message}
      </Text>
      {actionLabel && onAction ? (
        <View className="mt-2">
          <Button onPress={onAction} size="sm" variant="secondary">
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
