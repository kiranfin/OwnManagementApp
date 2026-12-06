import { Flame, GraduationCap, ListTodo, Zap } from "../ui/icons";
import { AppColors } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";
import { TagTone } from "../ui/Tag";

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

export function laneColor(lane: PriorityLane, colors: AppColors) {
  if (lane === "MAIN") return colors.primary;
  if (lane === "SIDE") return colors.warning;
  return colors.success;
}

/** Readable lane color for small text (the accent, warning and success text tones). */
export function laneTextColor(lane: PriorityLane, colors: AppColors) {
  if (lane === "MAIN") return colors.accentText;
  if (lane === "SIDE") return colors.warningText;
  return colors.successText;
}

/** Lane color for normal todos, a neutral grey for read-only entries from the device calendar. */
export function todoColor(todo: Todo, colors: AppColors) {
  return todo.source ? colors.muted : laneColor(todo.priorityLane, colors);
}

export function todoTextColor(todo: Todo, colors: AppColors) {
  return todo.source ? colors.textSoft : laneTextColor(todo.priorityLane, colors);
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
