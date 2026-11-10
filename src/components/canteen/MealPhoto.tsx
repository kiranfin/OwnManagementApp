import { useState } from "react";
import { Image, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { Utensils } from "../ui/icons";

type MealPhotoProps = {
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  uri: string | null;
};

/** Photo of a meal. Shows a soft tile with a fork and knife while loading, without a photo or when it fails. */
export function MealPhoto({ iconSize = 22, style, uri }: MealPhotoProps) {
  const colors = useThemeColors();
  const [failed, setFailed] = useState(false);

  return (
    <View style={[styles.frame, { backgroundColor: colors.input }, style]}>
      <Utensils color={colors.muted} size={iconSize} style={styles.icon} />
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

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  icon: {
    opacity: 0.5
  }
});
