import { ReactNode, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ContextTarget } from "../../../desktop/ContextTarget";
import { isTempId } from "../../../offline/tempId";
import { useTokens } from "../../../theme/useTokens";
import { Todo } from "../../../types";
import { TodoCheck } from "../../ui/Checkbox";
import { MoreHorizontal } from "../../ui/icons";
import { Tag } from "../../ui/Tag";
import { Text } from "../../ui/Text";
import { laneName, laneTone } from "../lanes";
import { SourceBadge, SourceIcon } from "../SourceBadge";
import { TodoBadges } from "../TodoBadges";
import { OpenTodoMenu } from "./todoMenu";

type DesktopTodoRowProps = {
  /** For the narrow side panel: the title gets the room, the menu is only on the right mouse button. */
  compact?: boolean;
  /** What stands in front of the lane: when the todo is due, or its time. */
  detail: string;
  onMenu: OpenTodoMenu;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  overdue?: boolean;
  selected: boolean;
  todo: Todo;
};

/** The button that opens the right click menu, shown while the mouse or the focus is on the row. */
function MoreButton({ onMenu, todo }: { onMenu: OpenTodoMenu; todo: Todo }) {
  const tokens = useTokens();
  const box = useRef<HTMLDivElement>(null);

  return (
    <div data-more ref={box}>
      <Pressable
        accessibilityLabel="Mehr Aktionen"
        accessibilityRole="button"
        className="size-8 items-center justify-center rounded-xs"
        onPress={() => {
          const rect = box.current?.getBoundingClientRect();
          if (rect) onMenu(todo, rect.left, rect.bottom);
        }}
      >
        <MoreHorizontal color={tokens.inkMuted} size={16} />
      </Pressable>
    </div>
  );
}

/**
 * One line of the list or of a day: check, title, badges, when and lane. It has a fixed height, a long title is cut off.
 * Read only entries show where they come from instead of the check and have no menu. The row opens through a target behind
 * its content, a button around the check and the menu button would nest buttons.
 */
export function DesktopTodoRow({ compact, detail, onMenu, onOpen, onToggle, overdue, selected, todo }: DesktopTodoRowProps) {
  const done = todo.status === "DONE";
  const hasMenu = !compact && !todo.source && !isTempId(todo.id);
  const lead: ReactNode = todo.source ? (
    <View className="size-11 items-center justify-center" pointerEvents="none">
      <SourceIcon color={todo.color} source={todo.source} />
    </View>
  ) : (
    <TodoCheck accessibilityLabel={done ? "Wieder öffnen" : "Als erledigt markieren"} done={done} onPress={() => onToggle(todo)} overdue={overdue} />
  );

  return (
    <ContextTarget onMenu={(x, y) => onMenu(todo, x, y)}>
      <div data-todo-row>
        <View className="h-11">
          <Pressable accessibilityLabel={todo.title} accessibilityRole="button" className={`rounded-sm ${selected ? "bg-accent-soft" : ""}`} onPress={() => onOpen(todo)} style={StyleSheet.absoluteFill} />
          <View className="h-11 flex-row items-center gap-2 pr-2" pointerEvents="box-none">
            {lead}
            <View className="min-w-0 flex-1" pointerEvents="none">
              <Text className={done ? "line-through" : ""} numberOfLines={1} tone={done ? "muted" : "ink"} variant="body">
                {todo.title}
              </Text>
            </View>
            {hasMenu ? <MoreButton onMenu={onMenu} todo={todo} /> : null}
            <View className="flex-row items-center gap-2" pointerEvents="none">
              <TodoBadges todo={todo} />
              {detail ? (
                <Text numberOfLines={1} tabular tone={overdue ? "danger" : "muted"} variant="bodyS">
                  {detail}
                </Text>
              ) : null}
              <View className={compact ? "" : "w-24"}>
                {todo.source ? <SourceBadge color={todo.color} source={todo.source} /> : <Tag label={laneName(todo.priorityLane)} tone={laneTone(todo.priorityLane)} />}
              </View>
            </View>
          </View>
        </View>
      </div>
    </ContextTarget>
  );
}
