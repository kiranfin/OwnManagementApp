import { isHexColor, userColorTones } from "../../theme/userColor";
import { useThemeStore } from "../../store/theme.store";
import { TagColor, UserColor } from "../../types/tag";
import { tagClasses, TagTone } from "./Tag";
import { tagTone } from "./tagInk";

/** How to tint a box and its text: classes for a named color or tag tone, styles for a picked one. */
export type ColorLook = {
  box: string;
  boxStyle?: { backgroundColor: string };
  text: string;
  textStyle?: { color: string };
};

/** Returns the look of any color, for places that draw a tinted box. */
export function useColorLook(): (color: UserColor | TagTone) => ColorLook {
  const mode = useThemeStore((state) => state.mode);

  return (color) => {
    if (isHexColor(color)) {
      const tones = userColorTones(color, mode);
      return { box: "", boxStyle: { backgroundColor: tones.soft }, text: "", textStyle: { color: tones.text } };
    }
    return tagClasses[color in tagClasses ? (color as TagTone) : tagTone(color as TagColor)];
  };
}
