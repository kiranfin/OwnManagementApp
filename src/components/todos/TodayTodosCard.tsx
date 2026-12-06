import { Fragment, useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { formatClock, formatShortDate, formatWeekday, startOfDay } from "../../utils/todoDates";
import { dayPosition, isMultiDay, isOverdue, lastDay, startForDay } from "../../utils/todoRange";
import { Card } from "../ui/Card";
import { TodoCheck } from "../ui/Checkbox";
import { Chip, ChipRow } from "../ui/Chip";
import { CalendarDays, Check, ChevronDown, Clock, SquareCheck, TextAlignStart } from "../ui/icons";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { laneColor, LaneFilter, laneName, laneTone, matchesLane } from "./lanes";
import { SourceBadge } from "./SourceBadge";
import { SwipeableTodoRow } from "./SwipeableTodoRow";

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
  return days === 1 ? "1 Tag drüber" : `${days} Tage drüber`;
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

/** Heute widget: progress ring, lane filter, overdue and today rows, todos without a time and the done list. */
export function TodayTodosCard({ onDelete, onOpen, onShowAll, onToggle, onTomorrow, todos }: TodayTodosCardProps) {
  const tokens = useTokens();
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
    const startAt = todo.startAt ?? "";
    // Todos over several days show "Tag 2/3" and the weekday of the last day instead of clock times.
    const position = !overdueRow && isMultiDay(todo) ? dayPosition(todo, buckets.todayStart) : null;
    const lastDayValue = lastDay(todo);

    return (
      <SwipeableTodoRow
        containerStyle={{ borderRadius: 12, overflow: "hidden" }}
        disabled={Boolean(todo.source)}
        key={todo.id}
        onComplete={() => onToggle(todo)}
        onDelete={() => onDelete(todo)}
        onTomorrow={() => onTomorrow(todo)}
      >
        <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-1 bg-surface active:bg-surface-sunken" onPress={() => onOpen(todo)}>
          <View className="w-11 pl-1">
            <Text numberOfLines={1} tabular tone={overdueRow ? "danger" : "ink"} variant="labelS">
              {overdueRow ? formatWeekday(startAt) : position ? `${position.index}/${position.total}` : todo.allDay ? "Ganz-" : formatClock(startAt)}
            </Text>
            <Text numberOfLines={1} tabular tone="muted" variant="caption">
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
          {todo.source ? (
            <View className="size-11 items-center justify-center">
              <CalendarDays color={tokens.inkMuted} size={20} />
            </View>
          ) : (
            <TodoCheck accessibilityLabel="Als erledigt markieren" done={false} onPress={() => onToggle(todo)} overdue={overdueRow} />
          )}
          <View className="min-w-0 flex-1 gap-1 py-2">
            <Text numberOfLines={1} variant="body">
              {todo.title}
            </Text>
            <View className="flex-row flex-wrap items-center gap-1.5">
              {todo.source ? <SourceBadge source={todo.source} /> : <Tag label={laneName(todo.priorityLane)} tone={laneTone(todo.priorityLane)} />}
              {todo.description ? (
                <View className="flex-row items-center gap-1">
                  <TextAlignStart color={tokens.inkMuted} size={12} />
                  <Text tone="muted" variant="caption">
                    Notiz
                  </Text>
                </View>
              ) : null}
              {overdueRow ? (
                <Text tone="danger" variant="caption">
                  {overdueLabel(lastDayValue ? lastDayValue.toISOString() : startAt, buckets.todayStart)}
                </Text>
              ) : null}
            </View>
          </View>
        </Pressable>
      </SwipeableTodoRow>
    );
  };

  return (
    <Card>
      <View className="flex-row items-center gap-3.5">
        <View style={{ height: RING_SIZE, width: RING_SIZE }}>
          <Svg height={RING_SIZE} width={RING_SIZE}>
            <Circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} fill="none" r={RING_RADIUS} stroke={tokens.accentSoft} strokeWidth={RING_STROKE} />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              fill="none"
              origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
              r={RING_RADIUS}
              rotation={-90}
              stroke={tokens.accent}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              strokeLinecap="round"
              strokeWidth={RING_STROKE}
            />
          </Svg>
          <View className="absolute inset-0 items-center justify-center">
            <Text tabular tone="accent" variant="caption">
              {doneCount}/{total}
            </Text>
          </View>
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text variant="h5">Deine Todos heute</Text>
          <Text tone="muted" variant="bodyS">
            {openAll.length} offen
            {buckets.overdue.length ? <Text tone="danger" variant="bodyS">{`, ${buckets.overdue.length} überfällig`}</Text> : null}
          </Text>
        </View>
        <Pressable accessibilityRole="link" className="min-h-11 justify-center px-1" hitSlop={6} onPress={onShowAll}>
          <Text tone="accent" variant="labelS">
            Alle
          </Text>
        </Pressable>
      </View>

      <ChipRow>
        {LANE_FILTERS.map((item) => (
          <Chip
            active={lane === item.key}
            count={openAll.filter((todo) => item.key === "ALL" || todo.priorityLane === item.key).length}
            dotColor={item.key === "ALL" ? undefined : laneColor(item.key, tokens)}
            key={item.key}
            label={item.label}
            onPress={() => setLane(item.key)}
          />
        ))}
      </ChipRow>

      {overdue.length || today.length ? (
        <View className="gap-0.5">
          {overdue.length ? (
            <View>
              <Text className="px-1 pb-1 pt-2" tone="danger" variant="labelS">
                Überfällig
              </Text>
              {overdue.map((todo) => renderRow(todo, true))}
            </View>
          ) : null}
          {today.length ? (
            <View>
              <Text className="px-1 pb-1 pt-2" tone="muted" variant="labelS">
                Heute
              </Text>
              {today.map((todo, index) => (
                <Fragment key={todo.id}>
                  {index === nowLineAt ? <NowLine now={now} /> : null}
                  {renderRow(todo, false)}
                </Fragment>
              ))}
              {nowLineAt === today.length ? <NowLine now={now} /> : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {untimed.length ? (
        <View className="gap-2 rounded-md bg-paper p-3">
          <View className="flex-row items-center gap-1.5 px-0.5">
            <Clock color={tokens.inkMuted} size={14} />
            <Text tone="muted" variant="labelS">
              Wann du Zeit hast
            </Text>
            <Text className="ml-auto" tabular tone="muted" variant="caption">
              {untimed.length}
            </Text>
          </View>
          <ChipRow>
            {untimed.map((todo) => (
              <Pressable
                accessibilityRole="button"
                className="min-h-11 max-w-full flex-row items-center rounded-sm border border-line bg-surface pr-3 active:bg-surface-sunken"
                key={todo.id}
                onPress={() => onOpen(todo)}
              >
                {todo.source ? (
                  <View className="size-11 items-center justify-center">
                    <CalendarDays color={tokens.inkMuted} size={18} />
                  </View>
                ) : (
                  <TodoCheck accessibilityLabel="Als erledigt markieren" done={false} onPress={() => onToggle(todo)} />
                )}
                <Text className="shrink" numberOfLines={1} variant="labelS">
                  {todo.title}
                </Text>
              </Pressable>
            ))}
          </ChipRow>
        </View>
      ) : null}

      {isEmpty ? (
        <View className="items-center gap-1.5 pb-2 pt-4">
          <View className="size-11 items-center justify-center rounded-sm bg-success-soft">
            <Check color={tokens.successText} size={22} strokeWidth={2.5} />
          </View>
          <Text variant="h6">{doneItems.length ? "Alles erledigt" : "Nichts geplant"}</Text>
          <Text tone="muted" variant="bodyS">
            {doneItems.length ? "Genieß den Feierabend." : "Neue Todos legst du unter „Alle“ an."}
          </Text>
        </View>
      ) : null}

      {doneItems.length ? (
        <View>
          <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1.5 self-start px-1.5" onPress={() => setShowDone((value) => !value)}>
            <SquareCheck color={tokens.inkMuted} size={15} />
            <Text tone="muted" variant="labelS">
              {showDone ? "Erledigte ausblenden" : `${doneItems.length} erledigt`}
            </Text>
            <View style={{ transform: [{ rotate: showDone ? "180deg" : "0deg" }] }}>
              <ChevronDown color={tokens.inkMuted} size={14} />
            </View>
          </Pressable>
          {showDone
            ? doneItems.map((todo) => (
                <Pressable accessibilityRole="button" className="min-h-11 flex-row items-center gap-1 pl-1" key={todo.id} onPress={() => onOpen(todo)}>
                  <TodoCheck accessibilityLabel="Wieder öffnen" done onPress={() => onToggle(todo)} />
                  <Text className="flex-1 line-through" numberOfLines={1} tone="muted" variant="body">
                    {todo.title}
                  </Text>
                </Pressable>
              ))
            : null}
        </View>
      ) : null}
    </Card>
  );
}

function NowLine({ now }: { now: Date }) {
  return (
    <View className="h-[22px] flex-row items-center gap-2 px-1">
      <Text className="w-11" tabular tone="accent" variant="caption">
        {formatClock(now)}
      </Text>
      <View className="size-[7px] rounded-full bg-accent" />
      <View className="h-0.5 flex-1 rounded-full bg-accent opacity-35" />
    </View>
  );
}
