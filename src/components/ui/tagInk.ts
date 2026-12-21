import { Tokens } from "../../theme/palette";
import { TagColor } from "../../types";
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

/** The text color of a color's tag, for places that need a plain color (dots, icons). */
export const tagInk = (tokens: Tokens, color: TagColor) => tokens[INK_KEY[color]];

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
