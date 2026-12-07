import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Utensils } from "../ui/icons";

type MealPhotoProps = {
  className?: string;
  iconSize?: number;
  uri: string | null;
};

/** Photo of a meal. Shows a sunken tile with a fork and knife while loading, without a photo or when it fails. */
export function MealPhoto({ className, iconSize = 22, uri }: MealPhotoProps) {
  const tokens = useTokens();
  const [failed, setFailed] = useState(false);

  return (
    <View className={`items-center justify-center overflow-hidden bg-surface-sunken ${className ?? ""}`}>
      <Utensils color={tokens.inkMuted} size={iconSize} style={{ opacity: 0.5 }} />
      {uri && !failed ? (
        <Image
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
          // maxmanager serves full size photos (around 1 MB). Android decodes them at view size with this.
          resizeMethod="resize"
          resizeMode="cover"
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}
