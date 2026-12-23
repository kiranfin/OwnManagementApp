import { Tokens } from "../../theme/palette";
import { isHexColor } from "../../theme/userColor";
import { TagColor, UserColor } from "../../types/tag";
import type { TagTone } from "./Tag";

const INK_KEY = {
  AMBER: "tagAmberText",
  BLUE: "tagBlueText",
  GREEN: "tagGreenText",
  PLUM: "tagPlumText",
  RED: "tagRedText",
  STONE: "tagStoneText",
  TEAL: "tagTealText"
} as const satisfies Record<TagColor, keyof Tokens>;

/** The plain color of a tag color, for dots and icons. A picked color is its own. */
export const tagInk = (tokens: Tokens, color: UserColor) => (isHexColor(color) ? color : tokens[INK_KEY[color]]);

const TONES = {
  AMBER: "amber",
  BLUE: "blue",
  GREEN: "green",
  PLUM: "plum",
  RED: "red",
  STONE: "stone",
  TEAL: "teal"
} as const satisfies Record<TagColor, TagTone>;

/** The tag tone of a color, for `Tag`, `IconTile` and widget pills. */
export const tagTone = (color: TagColor) => TONES[color];
