import { View } from "react-native";
import { UniEvent, UniToday } from "../../types";
import { formatClock, formatDayLabel, dayDiff } from "../../utils/todoDates";
import { countdownLabel } from "../../utils/uni";
import { eventName, deadlinesDueToday, examLine, startsLine, thenLine, tomorrowLine } from "../../utils/uniToday";
import { todayWidgetText } from "../today/TodayWidget";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";
import { TodayUniDeadlines } from "./TodayUniDeadlines";

const TEXT = todayWidgetText.green;

type FaceProps = { now: Date; today: UniToday };

/** The next date as a big time with its name and when it starts, then what follows, the near submissions and the next exam. */
export function TodayUniNext({ now, today }: FaceProps) {
  const next = today.nextEvent;
  if (!next) return null;

  const sameDay = dayDiff(next.startAt, now) === 0;
  const then = sameDay ? thenLine(today) : null;
  const exam = examLine(today.nextExam, now);

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3.5">
        <View>
          <Text className={TEXT} variant="caption">
            Als Nächstes
          </Text>
          <Text className={TEXT} tabular variant="h1">
            {formatClock(next.startAt)}
          </Text>
        </View>
        <View className="min-w-0 flex-1 pt-3.5">
          <Text className={TEXT} numberOfLines={1} variant="h6">
            {eventName(next)}
          </Text>
          <Text className={TEXT} numberOfLines={1} variant="bodyS">
            {sameDay ? startsLine(next, now) : [formatDayLabel(next.startAt), next.location].filter(Boolean).join(", ")}
          </Text>
        </View>
      </View>
      {then ? (
        <Text className={TEXT} variant="bodyS">
          {then}
        </Text>
      ) : null}
      <TodayUniDeadlines deadlines={today.deadlines.slice(0, 2)} now={now} />
      {exam ? (
        <Text className={TEXT} variant="labelS">
          {exam}
        </Text>
      ) : null}
    </View>
  );
}

type DeadlineFaceProps = FaceProps & { onComplete: (todoId: string) => void };

/** A day with submissions due: how long is left until the first one, the rows with "Erledigt", and what is next. */
export function TodayUniDue({ now, onComplete, today }: DeadlineFaceProps) {
  const due = deadlinesDueToday(today.deadlines, now);
  const tomorrow = tomorrowLine(today.nextEvent, now);

  return (
    <View className="gap-3">
      <View>
        <Text className={TEXT} variant="caption">
          {`Heute fällig, ${formatClock(due[0].dueAt)}`}
        </Text>
        <Text className={TEXT} tabular variant="h1">
          {countdownLabel(due[0].dueAt, now)}
        </Text>
      </View>
      <TodayUniDeadlines deadlines={due} now={now} onComplete={(deadline) => onComplete(deadline.todoId)} />
      {tomorrow ? (
        <Text className={TEXT} variant="bodyS">
          {tomorrow}
        </Text>
      ) : null}
    </View>
  );
}

function ExamRow({ exam, now }: { exam: UniEvent; now: Date }) {
  const days = dayDiff(exam.startAt, now);

  return (
    <View className="min-h-12 flex-row items-center gap-2.5 py-1.5">
      <UniCourseTile abbreviation={exam.abbreviation ?? "?"} color={exam.color ?? "STONE"} size={32} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="labelS">
          {exam.title}
        </Text>
        <Text numberOfLines={1} tabular tone="muted" variant="bodyS">
          {`${formatDayLabel(exam.startAt)}, ${formatClock(exam.startAt)}`}
        </Text>
      </View>
      <Text tabular variant="labelS">
        {days === 1 ? "1 Tag" : `${days} Tage`}
      </Text>
    </View>
  );
}

/** Exam phase: the days to the next exam as the big number, then the exams of the coming month. */
export function TodayUniExams({ now, today }: FaceProps) {
  const [first, ...rest] = today.upcomingExams;
  const days = dayDiff(first.startAt, now);

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3.5">
        <View className="items-center">
          <Text className={TEXT} tabular variant="h1">
            {days}
          </Text>
          <Text className={TEXT} variant="labelS">
            {days === 1 ? "Tag" : "Tage"}
          </Text>
        </View>
        <View className="min-w-0 flex-1">
          <Text className={TEXT} variant="caption">
            Nächste Prüfung
          </Text>
          <Text className={TEXT} numberOfLines={2} variant="h6">
            {first.title}
          </Text>
          <Text className={TEXT} tabular variant="bodyS">
            {[`${formatDayLabel(first.startAt)}, ${formatClock(first.startAt)}`, first.location].filter(Boolean).join(", ")}
          </Text>
        </View>
      </View>
      {rest.length ? (
        <View className="rounded-md bg-surface px-3 py-1">
          {rest.slice(0, 3).map((exam) => (
            <ExamRow exam={exam} key={exam.id} now={now} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
