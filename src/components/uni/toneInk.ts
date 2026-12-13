import { Tokens } from "../../theme/palette";
import { UniColor } from "../../types";

const INK_KEY = {
  AMBER: "tagAmberText",
  BLUE: "tagBlueText",
  GREEN: "tagGreenText",
  PLUM: "tagPlumText",
  RED: "tagRedText",
  STONE: "tagStoneText",
  TEAL: "tagTealText"
} as const satisfies Record<UniColor, keyof Tokens>;

/** The text color of a course color's tag, for places that need a plain color (chip dots). */
export const courseInk = (tokens: Tokens, color: UniColor) => tokens[INK_KEY[color]];
