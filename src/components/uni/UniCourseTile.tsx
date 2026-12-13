import { View } from "react-native";
import { UniCourseRef } from "../../types";
import { uniTone } from "../../utils/uni";
import { tagClasses } from "../ui/Tag";
import { Text } from "../ui/Text";

type UniCourseTileProps = UniCourseRef & {
  /** 40 in lists and headers, 32 in dense rows. */
  size?: 32 | 40;
};

/** The abbreviation of a course on a tile in the course's color (radius 12). Every Uni row starts with it. */
export function UniCourseTile({ abbreviation, color, size = 40 }: UniCourseTileProps) {
  const classes = tagClasses[uniTone(color)];

  return (
    <View accessibilityElementsHidden className={`${size === 40 ? "size-10" : "size-8"} items-center justify-center rounded-sm ${classes.box}`} importantForAccessibility="no-hide-descendants">
      <Text className={classes.text} numberOfLines={1} variant={size === 40 ? "labelS" : "caption"}>
        {abbreviation}
      </Text>
    </View>
  );
}
