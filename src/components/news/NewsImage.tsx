import { useState } from "react";
import { Image, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { Newspaper } from "../ui/icons";

type NewsImageProps = {
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  uri: string | null;
};

/** Teaser image of a headline. Shows a soft tile with a newspaper icon while loading, without an image or when it fails. */
export function NewsImage({ iconSize = 20, style, uri }: NewsImageProps) {
  const colors = useThemeColors();
  const [failed, setFailed] = useState(false);

  return (
    <View style={[styles.frame, { backgroundColor: colors.input }, style]}>
      <Newspaper color={colors.muted} size={iconSize} style={styles.icon} />
      {uri && !failed ? (
        <Image
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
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
