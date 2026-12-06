import { ReactNode } from "react";
import { View } from "react-native";
import { ChevronLeft, X } from "./icons";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

type ScreenHeaderProps = {
  /** Buttons on the right, usually IconButtons or a segmented switch. */
  actions?: ReactNode;
  /** Shows a back button and switches to the compact sub screen layout. */
  onBack?: () => void;
  /** Like onBack, but with a close icon. For editors that open on top of a screen. */
  onClose?: () => void;
  subtitle?: ReactNode;
  title: string;
};

/**
 * The one header every screen uses.
 * Without onBack (tab start screens): subtitle above a large h1 title.
 * With onBack or onClose (sub screens): back or close button, h3 title and a short summary below it.
 */
export function ScreenHeader({ actions, onBack, onClose, subtitle, title }: ScreenHeaderProps) {
  if (!onBack && !onClose) {
    return (
      <View className="flex-row items-end justify-between gap-3 pt-2">
        <View className="min-w-0 flex-1">
          {subtitle ? (
            <Text numberOfLines={1} tone="muted" variant="body">
              {subtitle}
            </Text>
          ) : null}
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
        {subtitle ? (
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actions ? <View className="flex-row items-center gap-1">{actions}</View> : null}
    </View>
  );
}
