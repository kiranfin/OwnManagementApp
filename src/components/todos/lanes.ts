import { Flame, GraduationCap, ListTodo, Zap } from "../ui/icons";
import { AppColors, ThemeMode } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";

export type LaneFilter = "ALL" | PriorityLane;

export const LANES: PriorityLane[] = ["MAIN", "SIDE", "UNI_WORK"];

export function laneName(lane: PriorityLane) {
  if (lane === "MAIN") return "Haupt";
  if (lane === "SIDE") return "Side";
  return "Uni / Work";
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

/** Darker lane shade for small text so it stays readable on light cards. */
export function laneTextColor(lane: PriorityLane, colors: AppColors, mode: ThemeMode) {
  if (mode === "dark" || lane === "MAIN") return laneColor(lane, colors);
  if (lane === "SIDE") return "#C2410C";
  return "#047857";
}

/** Lane color for normal todos, a neutral grey for read-only entries from the device calendar. */
export function todoColor(todo: Todo, colors: AppColors) {
  return todo.source ? colors.muted : laneColor(todo.priorityLane, colors);
}

export function todoTextColor(todo: Todo, colors: AppColors, mode: ThemeMode) {
  return todo.source ? colors.textSoft : laneTextColor(todo.priorityLane, colors, mode);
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
