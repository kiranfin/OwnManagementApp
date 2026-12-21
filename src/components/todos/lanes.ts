import { Flame, GraduationCap, ListTodo, Zap } from "../ui/icons";
import type { Tokens } from "../../theme/palette";
import { isHexColor } from "../../theme/userColor";
import { HexColor, PriorityLane, TagColor, Todo, UserColor } from "../../types";
import { isExamTodo } from "../../utils/uniDeadlines";
import { TagTone, tagClasses } from "../ui/Tag";
import { tagTone } from "../ui/tagInk";

export type LaneFilter = "ALL" | PriorityLane;

export const LANES: PriorityLane[] = ["MAIN", "SIDE", "UNI_WORK"];

export function laneName(lane: PriorityLane) {
  if (lane === "MAIN") return "Haupt";
  if (lane === "SIDE") return "Side";
  return "Uni / Work";
}

/** Tag tone of a lane: Haupt is the accent, Side amber, Uni / Work green. */
export function laneTone(lane: PriorityLane): TagTone {
  if (lane === "MAIN") return "accent";
  if (lane === "SIDE") return "amber";
  return "green";
}

export function laneShortName(lane: LaneFilter) {
  if (lane === "ALL") return "Alle";
  if (lane === "UNI_WORK") return "Uni";
  return laneName(lane);
}

export function laneColor(lane: PriorityLane, tokens: Tokens) {
  if (lane === "MAIN") return tokens.accent;
  if (lane === "SIDE") return tokens.warning;
  return tokens.success;
}

/** Soft background of a lane, for the lane pill and tinted boxes. */
export function laneSoftColor(lane: PriorityLane, tokens: Tokens) {
  if (lane === "MAIN") return tokens.accentSoft;
  if (lane === "SIDE") return tokens.warningSoft;
  return tokens.successSoft;
}

/** Readable lane color for small text (the accent, warning and success text tones). */
export function laneTextColor(lane: PriorityLane, tokens: Tokens) {
  if (lane === "MAIN") return tokens.accentText;
  if (lane === "SIDE") return tokens.warningText;
  return tokens.successText;
}

/** Lane color for normal todos, a neutral grey for read-only entries from the device calendar. */
export function todoColor(todo: Todo, tokens: Tokens) {
  return todo.source ? tokens.inkMuted : laneColor(todo.priorityLane, tokens);
}

export function todoTextColor(todo: Todo, tokens: Tokens) {
  return todo.source ? tokens.inkSoft : laneTextColor(todo.priorityLane, tokens);
}

/** Entries from the device calendar are not part of any lane, so lane filters hide them. */
export function matchesLane(todo: Todo, lane: LaneFilter) {
  return lane === "ALL" || (!todo.source && todo.priorityLane === lane);
}

export function laneIcon(lane: LaneFilter) {
  if (lane === "ALL") return ListTodo;
  if (lane === "MAIN") return Flame;
  if (lane === "SIDE") return Zap;
  return GraduationCap;
}

export function nextLane(lane: PriorityLane): PriorityLane {
  return LANES[(LANES.indexOf(lane) + 1) % LANES.length];
}

/** The 2px left edge of a chip in a tag color (the text tone of its tag). */
const TAG_EDGE: Record<TagColor, string> = {
  AMBER: "border-tag-amber-text",
  BLUE: "border-tag-blue-text",
  GREEN: "border-tag-green-text",
  PLUM: "border-tag-plum-text",
  RED: "border-tag-red-text",
  STONE: "border-tag-stone-text",
  TEAL: "border-tag-teal-text"
};

/**
 * Class names of a calendar chip or bar: tinted box, text and the 2px left edge. Tischtennis matches take the color of
 * their team, device calendar entries are stone and
 * an exam takes the color of its course (`courseColor`) instead of the green of the Uni lane.
 */
export function todoChipClasses(todo: Todo, courseColor?: UserColor): { box: string; edge: string; hex?: HexColor; text: string } {
  const color = todo.color ?? (courseColor && isExamTodo(todo) && !todo.source ? courseColor : undefined);
  // A picked color has no classes, the calendar paints it from `hex`.
  if (color && isHexColor(color)) return { box: "", edge: "", hex: color, text: "" };
  if (color) return { ...tagClasses[tagTone(color)], edge: TAG_EDGE[color] };
  if (todo.source) return { box: "bg-tag-stone", edge: "border-ink-muted", text: "text-tag-stone-text" };
  if (todo.priorityLane === "MAIN") return { box: "bg-accent-soft", edge: "border-accent", text: "text-accent-text" };
  if (todo.priorityLane === "SIDE") return { box: "bg-tag-amber", edge: "border-warning", text: "text-tag-amber-text" };
  return { box: "bg-tag-green", edge: "border-success", text: "text-tag-green-text" };
}
