/** The seven tag colors the user can give a thing (Uni course, team in the calendar). */
/** Any color picked on the color wheel, as `#RRGGBB`. */
export type HexColor = `#${string}`;

/** A named tag color or a picked one. */
export type UserColor = TagColor | HexColor;

export type TagColor = "BLUE" | "PLUM" | "AMBER" | "TEAL" | "RED" | "STONE" | "GREEN";
