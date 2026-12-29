import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../../ui/Text";

/** The head of a module page in the Windows app: title, one line about what is on it and the actions on the right. */
export function PageHeader({ actions, subtitle, title }: { actions?: ReactNode; subtitle?: string; title: string }) {
  return (
    <View className="min-h-11 flex-row flex-wrap items-center gap-3">
      <Text accessibilityRole="header" variant="h2">
        {title}
      </Text>
      <Text className="min-w-0 flex-1 pt-1.5" numberOfLines={1} tone="muted" variant="body">
        {subtitle}
      </Text>
      {actions ? <View className="flex-row items-center gap-2">{actions}</View> : null}
    </View>
  );
}
