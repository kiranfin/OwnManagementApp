import { View } from "react-native";
import { useUniEvents, useUniToday } from "../../hooks/useUni";
import { useTokens } from "../../theme/useTokens";
import { startOfWeek, widgetState } from "../../utils/uni";
import { weekLabel } from "../../utils/uniEvents";
import { todayHeadline } from "../../utils/uniToday";
import { buildUniWeek, uniNextUp } from "../../utils/uniWeek";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink, todayWidgetText } from "../today/TodayWidget";
import { AlertCircle, GraduationCap } from "../ui/icons";
import { Text } from "../ui/Text";
import { TodayUniNextRow } from "./TodayUniNextRow";
import { UniWeekLegend, UniWeekStrip } from "./UniWeekStrip";

/** Plum, so Uni does not look like Haushalt, Schritte and Tischtennis, which are green. */
const TONE = "plum";
const TEXT = todayWidgetText[TONE];

/**
 * Uni on Heute (variant E of the Uni widget canvas): the week from Monday to Sunday with dates, submissions and exams
 * as chips, and the next thing below. Shows nothing without a calendar link or when the week and the semester are empty.
 */
export function TodayUniWidget({ onOpen }: { onOpen: () => void }) {
  const tokens = useTokens();
  const now = new Date();
  const weekStart = startOfWeek(now);
  const today = useUniToday();
  const events = useUniEvents(weekStart);

  if (!today.data || today.data.status.feeds === 0) return null;

  const data = today.data;
  const next = uniNextUp(data, now);
  const days = buildUniWeek(events.data?.events ?? [], data.deadlines, weekStart, now);
  if (!next && days.every((day) => day.marks.length === 0)) return null;

  const summary = (
    <View className="flex-row items-center gap-3">
      <Text className={TEXT} variant="caption">
        {todayHeadline(widgetState(data, now), data, now)}
      </Text>
      <TodayWidgetLink label="Alle" onPress={onOpen} tone={TONE} />
    </View>
  );

  return (
    <TodayWidget tone={TONE}>
      <TodayWidgetHeader icon={GraduationCap} right={summary} title="Uni" tone={TONE} />
      <Text className={TEXT} tabular variant="caption">
        {weekLabel(weekStart)}
      </Text>
      <UniWeekStrip days={days} />
      {next ? <TodayUniNextRow next={next} onPress={onOpen} /> : null}
      <UniWeekLegend textClassName={TEXT} />
      {data.status.failing ? (
        <View className="flex-row items-center gap-1.5">
          <AlertCircle color={tokens.tagPlumText} size={14} />
          <Text className={TEXT} variant="caption">
            Sync klappt gerade nicht, die Daten können alt sein
          </Text>
        </View>
      ) : null}
    </TodayWidget>
  );
}
