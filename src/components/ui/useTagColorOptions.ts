import { useTokens } from "../../theme/useTokens";
import { TagColor } from "../../types/tag";
import { ColorOption } from "./ColorChoice";
import { tagInk } from "./tagInk";

const LABELS: Record<TagColor, string> = {
  BLUE: "Blau",
  PLUM: "Pflaume",
  AMBER: "Senf",
  TEAL: "Türkis",
  RED: "Rot",
  GREEN: "Grün",
  STONE: "Stein"
};

/** The seven tag colors as the presets of a `ColorChoice`. */
export function useTagColorOptions(): ColorOption<TagColor>[] {
  const tokens = useTokens();
  return (Object.keys(LABELS) as TagColor[]).map((value) => ({ label: LABELS[value], swatch: tagInk(tokens, value), value }));
}
