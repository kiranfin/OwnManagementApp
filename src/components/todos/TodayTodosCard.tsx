import { Fragment, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Check, ChevronDown, Clock, SquareCheck, TextAlignStart } from "../ui/icons";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { Todo } from "../../types";
import { formatClock, formatShortDate, formatWeekday, startOfDay } from "../../utils/todoDates";
import { dayPosition, isMultiDay, isOverdue, lastDay, startForDay } from "../../utils/todoRange";
import { laneColor, LaneFilter, laneName, matchesLane, todoColor, todoTextColor } from "./lanes";
import { SourceBadge } from "./SourceBadge";
import { SwipeableTodoRow } from "./SwipeableTodoRow";
import { TodoCheck } from "./TodoCheck";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

type TodayTodosCardProps = {
  onDelete: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onShowAll: () => void;
  onToggle: (todo: Todo) => void;
  onTomorrow: (todo: Todo) => void;
  todos: Todo[];
};

const RING_SIZE = 46;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const LANE_FILTERS: { key: LaneFilter; label: string }[] = [
  { key: "ALL", label: "Alle" },
  { key: "MAIN", label: "Haupt" },
  { key: "SIDE", label: "Side" },
  { key: "UNI_WORK", label: "Uni" }
];

function overdueLabel(value: string, todayStart: Date) {
  const days = Math.round((todayStart.getTime() - startOfDay(value).getTime()) / 86_400_000);
  return days === 1 ? "1 Tag" : `${days} Tage`;
}

function byStart(a: Todo, b: Todo) {
  return new Date(a.startAt ?? 0).getTime() - new Date(b.startAt ?? 0).getTime();
}

function useNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  return now;
}

export function TodayTodosCard({ onDelete, onOpen, onShowAll, onToggle, onTomorrow, todos }: TodayTodosCardProps) {
  const colors = useThemeColors();
  const now = useNow();
  const [lane, setLane] = useState<LaneFilter>("ALL");
  const [showDone, setShowDone] = useState(false);

  const buckets = useMemo(() => {
    const todayStart = startOfDay(now);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(todayStart.getDate() + 1);

    const overdue: Todo[] = [];
    const today: Todo[] = [];
    const untimed: Todo[] = [];
    const doneToday: Todo[] = [];

    for (const todo of todos) {
      if (todo.status === "DONE") {
        if (todo.completedAt && startOfDay(todo.completedAt).getTime() === todayStart.getTime()) doneToday.push(todo);
        continue;
      }
      if (todo.status !== "OPEN") continue;
      if (!todo.startAt) {
        untimed.push(todo);
        continue;
      }
      // A todo over several days stays in "Heute" on every day it covers, and is overdue only after its last day.
      if (isOverdue(todo, now)) overdue.push(todo);
      else if (startForDay(todo, todayStart) < tomorrowStart) today.push(todo);
    }

    return {
      doneToday,
      overdue: overdue.sort(byStart),
      today: today.sort((a, b) => startForDay(a, todayStart).getTime() - startForDay(b, todayStart).getTime()),
      todayStart,
      untimed
    };
  }, [now, todos]);

  const inLane = (todo: Todo) => matchesLane(todo, lane);
  // Entries from the device calendar are listed but never counted: they cannot be completed here.
  const openAll = [...buckets.overdue, ...buckets.today, ...buckets.untimed].filter((todo) => !todo.source);
  const overdue = buckets.overdue.filter(inLane);
  const today = buckets.today.filter(inLane);
  const untimed = buckets.untimed.filter(inLane);
  const doneItems = buckets.doneToday.filter(inLane);

  const total = openAll.length + buckets.doneToday.length;
  const doneCount = buckets.doneToday.length;
  const progress = total ? doneCount / total : 0;
  const nowIndex = today.findIndex((todo) => startForDay(todo, buckets.todayStart) > now);
  const nowLineAt = nowIndex === -1 ? today.length : nowIndex;
  const isEmpty = overdue.length + today.length + untimed.length === 0;

  const renderRow = (todo: Todo, overdueRow: boolean) => {
    const color = todoColor(todo, colors);
    const textColor = todoTextColor(todo, colors);
    const startAt = todo.startAt ?? "";
    // Todos over several days show "Tag 2/3" and the weekday of the last day instead of clock times.
    const position = !overdueRow && isMultiDay(todo) ? dayPosition(todo, buckets.todayStart) : null;
    const lastDayValue = lastDay(todo);

    return (
      <SwipeableTodoRow
        containerStyle={styles.swipeContainer}
        disabled={Boolean(todo.source)}
        key={todo.id}
        onComplete={() => onToggle(todo)}
        onDelete={() => onDelete(todo)}
        onTomorrow={() => onTomorrow(todo)}
      >
      <Pressable
        onPress={() => onOpen(todo)}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.input : colors.card }]}
      >
        <View style={styles.timeColumn}>
          <Text numberOfLines={1} style={[styles.timeMain, { color: overdueRow ? colors.danger : colors.text }]}>
            {overdueRow
              ? formatWeekday(startAt)
              : position
                ? `${position.index}/${position.total}`
                : todo.allDay
                  ? "Ganz-"
                  : formatClock(startAt)}
          </Text>
          <Text numberOfLines={1} style={[styles.timeSub, { color: colors.muted }]}>
            {overdueRow
              ? formatShortDate(startAt)
              : position && lastDayValue
                ? `bis ${formatWeekday(lastDayValue)}`
                : todo.allDay
                  ? "tägig"
                  : todo.endAt
                    ? formatClock(todo.endAt)
                    : ""}
          </Text>
        </View>
        <TodoCheck checked={false} color={color} onToggle={() => onToggle(todo)} readOnly={Boolean(todo.source)} />
        <View style={styles.rowBody}>
          <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
            {todo.title}
          </Text>
          <View style={styles.metaRow}>
            {todo.source ? (
              <SourceBadge source={todo.source} />
            ) : (
              <>
                <View style={[styles.metaDot, { backgroundColor: color }]} />
                <Text style={[styles.metaText, { color: textColor }]}>{laneName(todo.priorityLane)}</Text>
              </>
            )}
            {todo.description ? (
              <View style={styles.metaInline}>
                <Text style={[styles.metaText, styles.metaMuted, { color: colors.muted }]}>·</Text>
                <TextAlignStart color={colors.muted} size={12} strokeWidth={2.2} />
                <Text style={[styles.metaText, styles.metaMuted, { color: colors.muted }]}>Notiz</Text>
              </View>
            ) : null}
            {overdueRow ? (
              <Text style={[styles.metaText, { color: colors.danger }]}>· {overdueLabel(lastDayValue ? lastDayValue.toISOString() : startAt, buckets.todayStart)}</Text>
            ) : null}
          </View>
        </View>
      </Pressable>
      </SwipeableTodoRow>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <View style={styles.ring}>
          <Svg height={RING_SIZE} width={RING_SIZE}>
            <Circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} fill="none" r={RING_RADIUS} stroke={colors.accentSoft} strokeWidth={RING_STROKE} />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              fill="none"
              origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
              r={RING_RADIUS}
              rotation={-90}
              stroke={colors.primary}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              strokeLinecap="round"
              strokeWidth={RING_STROKE}
            />
          </Svg>
          <View style={styles.ringLabelWrap}>
            <Text style={[styles.ringLabel, { color: colors.primary }]}>
              {doneCount}/{total}
            </Text>
          </View>
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Deine Todos heute</Text>
          <Text style={[styles.headerSub, { color: colors.muted }]}>
            {openAll.length} offen
            {buckets.overdue.length ? <Text style={{ color: colors.danger, fontFamily: fonts.bold }}> · {buckets.overdue.length} überfällig</Text> : null}
          </Text>
        </View>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={onShowAll} style={styles.allButton}>
          <Text style={[styles.allButtonText, { color: colors.primary }]}>Alle</Text>
        </Pressable>
      </View>

      <View style={styles.chips}>
        {LANE_FILTERS.map((item) => {
          const active = lane === item.key;
          const count = openAll.filter((todo) => item.key === "ALL" || todo.priorityLane === item.key).length;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={item.key}
              onPress={() => setLane(item.key)}
              style={[styles.chip, { backgroundColor: active ? colors.text : colors.input }]}
            >
              {item.key !== "ALL" ? <View style={[styles.chipDot, { backgroundColor: laneColor(item.key, colors) }]} /> : null}
              <Text style={[styles.chipText, { color: active ? colors.card : colors.textSoft }]}>{item.label}</Text>
              <Text style={[styles.chipCount, { color: active ? colors.card : colors.textSoft }]}>{count}</Text>
            </Pressable>
          );
        })}
      </View>

      {overdue.length || today.length ? (
        <View style={styles.groups}>
          {overdue.length ? (
            <View>
              <Text style={[styles.groupLabel, { color: colors.danger }]}>ÜBERFÄLLIG</Text>
              {overdue.map((todo) => renderRow(todo, true))}
            </View>
          ) : null}
          {today.length ? (
            <View>
              <Text style={[styles.groupLabel, { color: colors.muted }]}>HEUTE</Text>
              {today.map((todo, index) => (
                <Fragment key={todo.id}>
                  {index === nowLineAt ? <NowLine colors={colors} now={now} /> : null}
                  {renderRow(todo, false)}
                </Fragment>
              ))}
              {nowLineAt === today.length ? <NowLine colors={colors} now={now} /> : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {untimed.length ? (
        <View style={[styles.untimedBox, { backgroundColor: colors.background }]}>
          <View style={styles.untimedHeader}>
            <Clock color={colors.muted} size={14} strokeWidth={2.2} />
            <Text style={[styles.untimedTitle, { color: colors.muted }]}>Wann du Zeit hast</Text>
            <Text style={[styles.untimedCount, { color: colors.muted }]}>{untimed.length}</Text>
          </View>
          <View style={styles.untimedChips}>
            {untimed.map((todo) => (
              <Pressable
                key={todo.id}
                onPress={() => onOpen(todo)}
                style={({ pressed }) => [
                  styles.untimedChip,
                  { backgroundColor: pressed ? colors.input : colors.card, borderColor: colors.border }
                ]}
              >
                <TodoCheck checked={false} color={todoColor(todo, colors)} onToggle={() => onToggle(todo)} readOnly={Boolean(todo.source)} size={20} />
                <Text numberOfLines={1} style={[styles.untimedChipText, { color: colors.text }]}>
                  {todo.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {isEmpty ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.successSoft }]}>
            <Check color={colors.success} size={22} strokeWidth={2.5} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{doneItems.length ? "Alles erledigt" : "Nichts geplant"}</Text>
          <Text style={[styles.emptySub, { color: colors.muted }]}>
            {doneItems.length ? "Genieß den Feierabend." : "Neue Todos legst du unter „Alle“ an."}
          </Text>
        </View>
      ) : null}

      {doneItems.length ? (
        <View>
          <Pressable accessibilityRole="button" onPress={() => setShowDone((value) => !value)} style={styles.doneToggle}>
            <SquareCheck color={colors.muted} size={15} strokeWidth={2.2} />
            <Text style={[styles.doneToggleText, { color: colors.muted }]}>
              {showDone ? "Erledigte ausblenden" : `${doneItems.length} erledigt`}
            </Text>
            <View style={{ transform: [{ rotate: showDone ? "180deg" : "0deg" }] }}>
              <ChevronDown color={colors.muted} size={14} />
            </View>
          </Pressable>
          {showDone
            ? doneItems.map((todo) => (
                <Pressable key={todo.id} onPress={() => onOpen(todo)} style={styles.doneRow}>
                  <TodoCheck checked color={laneColor(todo.priorityLane, colors)} onToggle={() => onToggle(todo)} />
                  <Text numberOfLines={1} style={[styles.doneTitle, { color: colors.muted }]}>
                    {todo.title}
                  </Text>
                </Pressable>
              ))
            : null}
        </View>
      ) : null}
    </View>
  );
}

function NowLine({ colors, now }: { colors: AppColors; now: Date }) {
  return (
    <View style={styles.nowLine}>
      <Text style={[styles.nowTime, { color: colors.primary }]}>{formatClock(now)}</Text>
      <View style={[styles.nowDot, { backgroundColor: colors.primary }]} />
      <View style={[styles.nowBar, { backgroundColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  allButton: {
    paddingHorizontal: 4,
    paddingVertical: 12
  },
  allButtonText: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  card: {
    borderRadius: 24,
    elevation: 2,
    gap: 14,
    paddingBottom: 14,
    paddingHorizontal: 16,
    paddingTop: 18,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.05,
    shadowRadius: 24
  },
  chip: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 34,
    paddingHorizontal: 12
  },
  chipCount: {
    fontSize: 12,
    fontFamily: fonts.bold,
    opacity: 0.7
  },
  chipDot: {
    borderRadius: 4,
    height: 8,
    width: 8
  },
  chipText: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingHorizontal: 2
  },
  doneRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 44,
    paddingLeft: 12,
    paddingRight: 4
  },
  doneTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: fonts.medium,
    textDecorationLine: "line-through"
  },
  doneToggle: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    height: 36,
    paddingHorizontal: 6
  },
  doneToggleText: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  empty: {
    alignItems: "center",
    gap: 6,
    paddingBottom: 8,
    paddingTop: 18
  },
  emptyIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  emptySub: {
    fontSize: 13
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: fonts.bold
  },
  groupLabel: {
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 0.3,
    paddingBottom: 4,
    paddingHorizontal: 4,
    paddingTop: 8
  },
  groups: {
    gap: 2
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    paddingHorizontal: 2
  },
  headerSub: {
    fontSize: 13,
    fontFamily: fonts.medium
  },
  headerText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: fonts.bold
  },
  metaDot: {
    borderRadius: 3,
    height: 6,
    width: 6
  },
  metaInline: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3
  },
  metaMuted: {
    fontFamily: fonts.medium
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  metaText: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  nowBar: {
    borderRadius: 1,
    flex: 1,
    height: 2,
    opacity: 0.35
  },
  nowDot: {
    borderRadius: 4,
    height: 7,
    width: 7
  },
  nowLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    height: 22,
    paddingHorizontal: 4
  },
  nowTime: {
    fontSize: 11,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.bold,
    width: 42
  },
  ring: {
    height: RING_SIZE,
    width: RING_SIZE
  },
  ringLabel: {
    fontSize: 12,
    fontFamily: fonts.bold
  },
  ringLabelWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center"
  },
  row: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 4
  },
  rowBody: {
    flex: 1,
    gap: 3,
    minWidth: 0,
    paddingVertical: 8
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  timeColumn: {
    width: 42
  },
  timeMain: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.bold
  },
  timeSub: {
    fontSize: 11,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.medium
  },
  swipeContainer: {
    borderRadius: 14,
    overflow: "hidden"
  },
  untimedBox: {
    borderRadius: 18,
    gap: 10,
    padding: 12
  },
  untimedChip: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    height: 40,
    maxWidth: "100%",
    paddingLeft: 10,
    paddingRight: 12
  },
  untimedChipText: {
    flexShrink: 1,
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  untimedChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  untimedCount: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    marginLeft: "auto"
  },
  untimedHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 2
  },
  untimedTitle: {
    fontSize: 12,
    fontFamily: fonts.bold
  }
});
