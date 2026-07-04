import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Calendar, Check, Circle, Plus, Search, SlidersHorizontal } from "lucide-react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { StateView } from "../../components/ui/StateView";
import { Muted } from "../../components/ui/Typography";
import { useTodos } from "../../hooks/useTodos";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { PriorityLane, Todo } from "../../types";

type LaneFilter = "ALL" | PriorityLane;

function laneName(lane: PriorityLane) {
  if (lane === "UNI_WORK") return "Uni/Work";
  if (lane === "MAIN") return "Haupt";
  return "Side";
}

function laneColor(lane: PriorityLane) {
  if (lane === "MAIN") return colors.primary;
  if (lane === "UNI_WORK") return colors.success;
  return colors.warning;
}

function deadlineLabel(deadline: string | null) {
  if (!deadline) return "Ohne Deadline";
  const date = new Date(deadline);
  return date.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

function TodoCard({ loading, onComplete, onOpen, todo }: { loading: boolean; onComplete: () => void; onOpen: () => void; todo: Todo }) {
  const done = todo.status === "DONE";
  const accent = laneColor(todo.priorityLane);

  return (
    <Card>
      <Pressable onPress={onOpen} style={styles.todoHeader}>
        <View style={[styles.checkCircle, done && styles.checkCircleDone, { borderColor: done ? colors.success : accent }]}>
          {done ? <Check color="#FFFFFF" size={14} /> : <Circle color={accent} size={12} />}
        </View>
        <View style={styles.todoText}>
          <Text numberOfLines={1} style={[styles.todoTitle, done && styles.done]}>{todo.title}</Text>
          {todo.description ? <Text numberOfLines={2} style={styles.description}>{todo.description}</Text> : null}
        </View>
      </Pressable>

      <View style={styles.metaRow}>
        <View style={[styles.badge, { backgroundColor: `${accent}18` }]}>
          <Text style={[styles.badgeText, { color: accent }]}>{laneName(todo.priorityLane)}</Text>
        </View>
        <View style={styles.badge}>
          <Calendar color={colors.muted} size={13} />
          <Text style={styles.badgeMuted}>{deadlineLabel(todo.deadline)}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeMuted}>{todo.area}</Text>
        </View>
      </View>

      <PrimaryButton
        loading={loading}
        onPress={onComplete}
        variant={done ? "secondary" : "primary"}
      >
        {done ? "Wieder oeffnen" : "Abhaken"}
      </PrimaryButton>
    </Card>
  );
}

export function TodosScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const todos = useTodos();
  const queryClient = useQueryClient();
  const [lane, setLane] = useState<LaneFilter>("ALL");
  const completeMutation = useMutation({
    mutationFn: (todo: Todo) => (todo.status === "DONE" ? todosApi.reopen(token, todo.id) : todosApi.complete(token, todo.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  const filteredTodos = useMemo(() => {
    const items = todos.data ?? [];
    if (lane === "ALL") return items;
    return items.filter((todo) => todo.priorityLane === lane);
  }, [lane, todos.data]);

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError) return <StateView message={todos.error.message} title="Todos konnten nicht geladen werden" type="error" />;

  const openCount = todos.data?.filter((todo) => todo.status !== "DONE").length ?? 0;

  return (
    <Screen>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.title}>Todos</Text>
          <Muted>{openCount} offen in deinen Lanes</Muted>
        </View>
        <Pressable onPress={() => navigation.navigate("CreateTodo")} style={styles.addButton}>
          <Plus color="#FFFFFF" size={20} />
        </Pressable>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchPill}>
          <Search color={colors.muted} size={16} />
          <Text style={styles.searchText}>Quick Todo, Kategorie, Deadline</Text>
        </View>
        <View style={styles.filterButton}>
          <SlidersHorizontal color={colors.primary} size={18} />
        </View>
      </View>

      <View style={styles.lanes}>
        {(["ALL", "MAIN", "SIDE", "UNI_WORK"] as LaneFilter[]).map((item) => (
          <Pressable key={item} onPress={() => setLane(item)} style={[styles.laneChip, lane === item && styles.laneChipActive]}>
            <Text style={[styles.laneText, lane === item && styles.laneTextActive]}>{item === "ALL" ? "Alle" : laneName(item)}</Text>
          </Pressable>
        ))}
      </View>

      {filteredTodos.length ? (
        filteredTodos.map((todo) => (
          <TodoCard
            key={todo.id}
            loading={completeMutation.isPending}
            onComplete={() => completeMutation.mutate(todo)}
            onOpen={() => navigation.navigate("EditTodo", { todo })}
            todo={todo}
          />
        ))
      ) : (
        <StateView title="Keine Todos" message="Lege dein erstes Todo an." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  badge: {
    alignItems: "center",
    backgroundColor: colors.input,
    borderRadius: 999,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  badgeMuted: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "900"
  },
  checkCircle: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    marginTop: 2,
    width: 24
  },
  checkCircleDone: {
    backgroundColor: colors.success
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18
  },
  done: {
    color: colors.muted,
    textDecorationLine: "line-through"
  },
  filterButton: {
    alignItems: "center",
    backgroundColor: colors.accentSoft,
    borderRadius: 14,
    height: 46,
    justifyContent: "center",
    width: 46
  },
  laneChip: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  laneChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  lanes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  laneText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "900"
  },
  laneTextActive: {
    color: "#FFFFFF"
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  searchPill: {
    alignItems: "center",
    backgroundColor: colors.input,
    borderRadius: 14,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14
  },
  searchText: {
    color: colors.muted,
    flex: 1,
    fontSize: 13,
    fontWeight: "700"
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900"
  },
  todoHeader: {
    flexDirection: "row",
    gap: 12
  },
  todoText: {
    flex: 1,
    gap: 4
  },
  todoTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  toolbar: {
    flexDirection: "row",
    gap: 10
  },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
