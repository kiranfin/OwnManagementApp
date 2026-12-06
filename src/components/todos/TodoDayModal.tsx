import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { CheckCircle2, Clock, Plus, X } from "../ui/icons";
import { CreateTodoInput } from "../../api/todos.api";
import { useThemeColors } from "../../store/theme.store";
import { PriorityLane, Todo } from "../../types";
import { parseQuickTodo } from "../../utils/parseQuickTodo";
import { addDays, formatClock, isSameDay, toIsoDate } from "../../utils/todoDates";
import { formatDayRange } from "../../utils/todoRange";
import { laneName, todoColor, todoTextColor } from "./lanes";
import { SourceBadge } from "./SourceBadge";
import { SwipeableTodoRow } from "./SwipeableTodoRow";
import { TodoCheck } from "./TodoCheck";
import { detailFormToCreate, emptyTodoForm } from "./todoForm";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

type TodoDayModalProps = {
  creating: boolean;
  day: Date | null;
  defaultLane: PriorityLane;
  onClose: () => void;
  onCreate: (input: CreateTodoInput, onSuccess: () => void) => void;
  onDelete: (todo: Todo) => void;
  /** Fires once the modal is fully dismissed (iOS needs this before another modal can open). */
  onDismiss?: () => void;
  onMoveToTomorrow: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  todos: Todo[];
  visible: boolean;
};

function timeRange(todo: Todo) {
  if (!todo.startAt) return "";
  const range = formatDayRange(todo);
  if (range) return range;
  if (todo.allDay) return "Ganztägig";
  const start = formatClock(todo.startAt);
  return todo.endAt ? `${start} – ${formatClock(todo.endAt)}` : start;
}

function relativeLabel(day: Date) {
  const today = new Date();
  if (isSameDay(day, today)) return "Heute";
  if (isSameDay(day, addDays(today, 1))) return "Morgen";
  if (isSameDay(day, addDays(today, -1))) return "Gestern";
  return null;
}

/**
 * Builds the create body for a quick-add line on the given day. Time ("14 Uhr") and lane ("#side")
 * typed into the line are picked up, the day always stays the one the modal was opened for.
 */
function quickAddInput(text: string, day: Date, defaultLane: PriorityLane): CreateTodoInput {
  const parsed = parseQuickTodo(text);
  const base = emptyTodoForm(parsed.lane ?? defaultLane);
  return detailFormToCreate({
    ...base,
    startDate: toIsoDate(day),
    startTime: parsed.time ?? base.startTime,
    title: parsed.title || text.trim()
  });
}

/** Centered popup with every todo of one calendar day plus a quick-add line for that day. */
export function TodoDayModal({
  creating,
  day,
  defaultLane,
  onClose,
  onCreate,
  onDelete,
  onDismiss,
  onMoveToTomorrow,
  onOpen,
  onToggle,
  todos,
  visible
}: TodoDayModalProps) {
  const colors = useThemeColors();
  const [draft, setDraft] = useState("");

  // A fresh day starts with an empty quick-add line.
  useEffect(() => {
    if (visible) setDraft("");
  }, [visible, day?.getTime()]);

  if (!day) return null;

  const doneCount = todos.filter((todo) => todo.status === "DONE").length;
  const relative = relativeLabel(day);
  const title = day.toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });
  const countLabel = todos.length === 1 ? "1 Todo" : `${todos.length} Todos`;
  const sub = [relative, countLabel, doneCount ? `${doneCount} erledigt` : null].filter(Boolean).join(" · ");
  const canAdd = Boolean(draft.trim()) && !creating;

  const add = () => {
    if (!canAdd) return;
    onCreate(quickAddInput(draft, day, defaultLane), () => setDraft(""));
  };

  return (
    <Modal animationType="fade" onDismiss={onDismiss} onRequestClose={onClose} transparent visible={visible}>
      {/* Modals render outside the app's root gesture view, so swipes need their own root on Android. */}
      <GestureHandlerRootView style={styles.flex}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.root}>
          <Pressable accessibilityLabel="Schließen" onPress={onClose} style={styles.backdrop} />
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                <Text style={[styles.sub, { color: colors.muted }]}>{sub}</Text>
              </View>
              <Pressable
                accessibilityLabel="Schließen"
                accessibilityRole="button"
                onPress={onClose}
                style={[styles.closeButton, { backgroundColor: colors.input }]}
              >
                <X color={colors.textSoft} size={17} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.list}
            >
              {todos.length === 0 ? (
                <View style={styles.empty}>
                  <CheckCircle2 color={colors.muted} size={30} />
                  <Text style={[styles.emptyText, { color: colors.muted }]}>Keine Todos an diesem Tag.</Text>
                </View>
              ) : (
                <View style={[styles.rows, { borderColor: colors.border }]}>
                  {todos.map((todo, index) => {
                    const done = todo.status === "DONE";
                    const color = todoColor(todo, colors);

                    return (
                      <View key={todo.id} style={index > 0 ? [styles.rowDivider, { borderTopColor: colors.border }] : null}>
                        <SwipeableTodoRow
                          disabled={Boolean(todo.source)}
                          onComplete={() => onToggle(todo)}
                          onDelete={() => onDelete(todo)}
                          onTomorrow={done ? undefined : () => onMoveToTomorrow(todo)}
                          reopen={done}
                        >
                          <Pressable
                            onPress={() => onOpen(todo)}
                            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.input : colors.card }]}
                          >
                            <TodoCheck checked={done} color={color} onToggle={() => onToggle(todo)} readOnly={Boolean(todo.source)} />
                            <View style={styles.rowBody}>
                              <Text
                                numberOfLines={2}
                                style={[styles.rowTitle, { color: done ? colors.muted : colors.text }, done && styles.struck]}
                              >
                                {todo.title}
                              </Text>
                              <View style={styles.meta}>
                                <View style={styles.metaItem}>
                                  <Clock color={colors.muted} size={12} strokeWidth={2.2} />
                                  <Text style={[styles.metaText, { color: colors.muted }]}>{timeRange(todo)}</Text>
                                </View>
                                {todo.source ? (
                                  <SourceBadge source={todo.source} />
                                ) : (
                                  <View style={styles.metaItem}>
                                    <View style={[styles.metaDot, { backgroundColor: color }]} />
                                    <Text style={[styles.metaText, { color: todoTextColor(todo, colors) }]}>
                                      {laneName(todo.priorityLane)}
                                    </Text>
                                  </View>
                                )}
                              </View>
                            </View>
                          </Pressable>
                        </SwipeableTodoRow>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            <View style={[styles.quickAdd, { backgroundColor: colors.input }]}>
              <TextInput
                accessibilityLabel="Schnell hinzufügen"
                blurOnSubmit={false}
                editable={!creating}
                onChangeText={setDraft}
                onSubmitEditing={add}
                placeholder="Todo hinzufügen, z.B. Arzt 14 Uhr"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                style={[styles.quickInput, { color: colors.text }]}
                value={draft}
              />
              <Pressable
                accessibilityLabel="Todo an diesem Tag hinzufügen"
                accessibilityRole="button"
                accessibilityState={{ disabled: !canAdd }}
                disabled={!canAdd}
                onPress={add}
                style={[styles.quickButton, { backgroundColor: canAdd ? colors.primary : colors.border }]}
              >
                <Plus color={canAdd ? colors.onAccent : colors.muted} size={20} strokeWidth={2.6} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: overlay.scrim
  },
  card: {
    borderRadius: 24,
    elevation: 10,
    gap: 12,
    maxHeight: "80%",
    padding: 16,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "90%"
  },
  closeButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 24
  },
  emptyText: {
    fontSize: 14,
    fontFamily: fonts.medium
  },
  flex: {
    flex: 1
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    paddingLeft: 4
  },
  headerText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  list: {
    flexGrow: 0,
    flexShrink: 1
  },
  listContent: {
    flexGrow: 0
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  metaDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  metaText: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  quickAdd: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5
  },
  quickButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  quickInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.medium,
    paddingVertical: 8
  },
  root: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 14
  },
  rowBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
    paddingVertical: 10
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  rows: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden"
  },
  struck: {
    textDecorationLine: "line-through"
  },
  sub: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  title: {
    fontSize: 20,
    fontFamily: fonts.bold
  }
});
