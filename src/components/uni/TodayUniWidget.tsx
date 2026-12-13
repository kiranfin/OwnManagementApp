import { useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { useUniToday } from "../../hooks/useUni";
import { useTokens } from "../../theme/useTokens";
import { useAuthStore } from "../../store/auth.store";
import { UniToday } from "../../types";
import { widgetState } from "../../utils/uni";
import { todayHeadline } from "../../utils/uniToday";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink, todayWidgetText } from "../today/TodayWidget";
import { AlertCircle, GraduationCap } from "../ui/icons";
import { Text } from "../ui/Text";
import { TodayUniDue, TodayUniExams, TodayUniNext } from "./TodayUniFaces";

const TONE = "green";

type TodayUniWidgetProps = {
  /** Ticks the todo off. The widget takes the row out of its own data at once. */
  onComplete: (todoId: string) => void;
  onOpen: () => void;
};

/**
 * Uni on Heute in the module tone, with one of four faces: submissions due today, a lecture day, the exam phase, or
 * the quiet "next up". Shows nothing without a calendar link or when the semester has nothing to say.
 */
export function TodayUniWidget({ onComplete, onOpen }: TodayUniWidgetProps) {
  const tokens = useTokens();
  const today = useUniToday();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);

  if (!today.data || today.data.status.feeds === 0) return null;

  const data = today.data;
  const now = new Date();
  const state = widgetState(data, now);
  const hasFace = state === "exam" ? data.upcomingExams.length > 0 : state === "deadline" || data.nextEvent !== null;
  if (!hasFace) return null;

  const complete = (todoId: string) => {
    queryClient.setQueryData<UniToday>(["uni", "today", userId], (current) => current && { ...current, deadlines: current.deadlines.filter((deadline) => deadline.todoId !== todoId) });
    onComplete(todoId);
  };
  const summary = (
    <View className="flex-row items-center gap-3">
      <Text className={todayWidgetText[TONE]} variant="caption">
        {todayHeadline(state, data, now)}
      </Text>
      <TodayWidgetLink label="Alle" onPress={onOpen} tone={TONE} />
    </View>
  );

  return (
    <TodayWidget tone={TONE}>
      <TodayWidgetHeader icon={GraduationCap} right={summary} title="Uni" tone={TONE} />
      {state === "deadline" ? <TodayUniDue now={now} onComplete={complete} today={data} /> : null}
      {state === "exam" ? <TodayUniExams now={now} today={data} /> : null}
      {state === "lecture" || state === "quiet" ? <TodayUniNext now={now} today={data} /> : null}
      {data.status.failing ? (
        <View className="flex-row items-center gap-1.5">
          <AlertCircle color={tokens.tagGreenText} size={14} />
          <Text className={todayWidgetText[TONE]} variant="caption">
            Sync klappt gerade nicht, die Daten können alt sein
          </Text>
        </View>
      ) : null}
    </TodayWidget>
  );
}
