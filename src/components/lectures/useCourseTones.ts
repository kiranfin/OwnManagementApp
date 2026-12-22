import { tagInk } from "../ui/tagInk";
import { useThemeStore } from "../../store/theme.store";
import { isHexColor, userColorTones } from "../../theme/userColor";
import { useTokens } from "../../theme/useTokens";
import { TagColor, UserColor } from "../../types/tag";

const SOFT_KEY = {
  AMBER: "tagAmber",
  BLUE: "tagBlue",
  GREEN: "tagGreen",
  PLUM: "tagPlum",
  RED: "tagRed",
  STONE: "tagStone",
  TEAL: "tagTeal"
} as const satisfies Record<TagColor, string>;

/** The two values of a course color for squares, rings and bars: `ink` stands out, `soft` is the tint. */
export function useCourseTones(): (color: UserColor) => { ink: string; soft: string } {
  const tokens = useTokens();
  const mode = useThemeStore((state) => state.mode);

  return (color) => {
    if (isHexColor(color)) {
      const tones = userColorTones(color, mode);
      return { ink: tones.text, soft: tones.soft };
    }
    return { ink: tagInk(tokens, color), soft: tokens[SOFT_KEY[color]] };
  };
}
