import { View } from "react-native";
import { UniCourseRef } from "../../types";
import { uniTone } from "../../utils/uni";
import { tagClasses } from "../ui/Tag";
import { Text } from "../ui/Text";

type UniCourseTileProps = UniCourseRef & {
  /** 40 in lists, 32 in dense rows, 56 on the course page. */
  size?: 32 | 40 | 56;
};

/** The abbreviation of a course on a tile in the course's color (radius 12). Every Uni row starts with it. */
export function UniCourseTile({ abbreviation, color, size = 40 }: UniCourseTileProps) {
  const classes = tagClasses[uniTone(color)];
  const box = size === 56 ? "size-14 rounded-md" : size === 40 ? "size-10 rounded-sm" : "size-8 rounded-sm";

  return (
    <View accessibilityElementsHidden className={`${box} items-center justify-center ${classes.box}`} importantForAccessibility="no-hide-descendants">
      <Text className={classes.text} numberOfLines={1} variant={size === 56 ? "h6" : size === 40 ? "labelS" : "caption"}>
        {abbreviation}
      </Text>
    </View>
  );
}
