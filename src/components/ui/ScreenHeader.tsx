import { ReactNode } from "react";
import { View } from "react-native";
import { ChevronLeft, X } from "./icons";
import { IconButton } from "./IconButton";
import { LiveDot } from "./LiveDot";
import { Text } from "./Text";

type ScreenHeaderProps = {
  /** Buttons on the right, usually IconButtons or a segmented switch. */
  actions?: ReactNode;
  /** Shows a back button and switches to the compact sub screen layout. */
  onBack?: () => void;
  /** Like onBack, but with a close icon. For editors that open on top of a screen. */
  onClose?: () => void;
  /** Puts a pulsing green dot before the subtitle: the screen gets its data pushed right now. */
  live?: boolean;
  subtitle?: ReactNode;
  title: string;
};

function Subtitle({ live, subtitle, variant }: { live?: boolean; subtitle: ReactNode; variant: "body" | "bodyS" }) {
  return (
    <View className="flex-row items-center gap-2">
      {live ? <LiveDot /> : null}
      <Text className="shrink" numberOfLines={1} tone="muted" variant={variant}>
        {subtitle}
      </Text>
    </View>
  );
}

/**
 * The one header every screen uses.
 * Without onBack (tab start screens): subtitle above a large h1 title.
 * With onBack or onClose (sub screens): back or close button, h3 title and a short summary below it.
 */
export function ScreenHeader({ actions, live, onBack, onClose, subtitle, title }: ScreenHeaderProps) {
  if (!onBack && !onClose) {
    return (
      <View className="flex-row items-end justify-between gap-3 pt-2">
        <View className="min-w-0 flex-1">
          {subtitle ? <Subtitle live={live} subtitle={subtitle} variant="body" /> : null}
          <Text numberOfLines={1} variant="h1">
            {title}
          </Text>
        </View>
        {actions ? <View className="flex-row items-center gap-1">{actions}</View> : null}
      </View>
    );
  }

  return (
    <View className="min-h-12 flex-row items-center gap-1 pt-1">
      {onClose ? (
        <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="plain" />
      ) : (
        <IconButton accessibilityLabel="Zurück" icon={ChevronLeft} onPress={onBack} tone="plain" />
      )}
      <View className="min-w-0 flex-1 pl-1">
        <Text numberOfLines={1} variant="h3">
          {title}
        </Text>
        {subtitle ? <Subtitle live={live} subtitle={subtitle} variant="bodyS" /> : null}
      </View>
      {actions ? <View className="flex-row items-center gap-1">{actions}</View> : null}
    </View>
  );
}
